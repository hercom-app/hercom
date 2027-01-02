import { useRef, useState, type ReactNode } from "react";
import {
  Animated,
  ScrollView,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SHEET_SHADOW } from "../ui";
import { HERCOM_COLORS, MOBILITY } from "../../constants/theme";

type HomeScrollSheetProps = {
  /** Alto visible al abrir la pantalla; el resto del mapa queda libre. */
  collapsedHeight: number;
  /** Distancia desde arriba de la pantalla cuando el panel cubre el mapa. */
  expandedTop: number;
  /** Altura de ClientTabBar desde el borde inferior; el panel termina justo encima. */
  bottomInset: number;
  children: ReactNode;
};

/** Asa + aire antes del contenido (debe coincidir con padding del handle). */
const SHEET_HANDLE_BLOCK = 30;

/**
 * Panel sobre el mapa que sube mientras el usuario hace scroll: los primeros
 * `travel` px de scroll mueven el panel; a partir de ahí se desplaza el contenido.
 * El contenedor padre debe usar `pointerEvents="box-none"` para que el mapa reciba
 * los toques por encima del panel.
 */
export function HomeScrollSheet({
  collapsedHeight,
  expandedTop,
  bottomInset,
  children,
}: HomeScrollSheetProps) {
  const { height: screenHeight } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const contentBlock = contentHeight + SHEET_HANDLE_BLOCK;
  const expandedMax = screenHeight - expandedTop - bottomInset;
  const fullHeight = Math.max(
    collapsedHeight,
    Math.min(
      expandedMax,
      Math.max(collapsedHeight, contentBlock > 0 ? contentBlock + 8 : collapsedHeight),
    ),
  );
  const travel = fullHeight - collapsedHeight;
  const range = Math.max(travel, 1);
  const scrollMinHeight = Math.max(collapsedHeight, contentBlock || collapsedHeight) + travel;

  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);

  const sheetTranslate = scrollY.interpolate({
    inputRange: [0, range],
    outputRange: [travel, 0],
    extrapolate: "clamp",
  });
  const contentTranslate = scrollY.interpolate({
    inputRange: [0, range],
    outputRange: [0, travel],
    extrapolate: "clamp",
  });

  function snapToEdge(offsetY: number) {
    if (offsetY <= 0 || offsetY >= travel) {
      return;
    }
    scrollRef.current?.scrollTo({
      y: offsetY < travel / 2 ? 0 : travel,
      animated: true,
    });
  }

  function handleEndDrag(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const velocity = event.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocity) < 0.3) {
      snapToEdge(event.nativeEvent.contentOffset.y);
    }
  }

  return (
    <Animated.View
      style={[
        {
          height: fullHeight,
          marginBottom: bottomInset,
          backgroundColor: HERCOM_COLORS.white,
          borderTopLeftRadius: MOBILITY.radius.sheet,
          borderTopRightRadius: MOBILITY.radius.sheet,
          overflow: "hidden",
          transform: [{ translateY: sheetTranslate }],
        },
        SHEET_SHADOW,
      ]}
    >
      <Animated.ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{
          minHeight: scrollMinHeight,
          paddingBottom: 8,
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        onScrollEndDrag={handleEndDrag}
        onMomentumScrollEnd={(event) => snapToEdge(event.nativeEvent.contentOffset.y)}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        bounces={false}
        overScrollMode="never"
      >
        <Animated.View style={{ transform: [{ translateY: contentTranslate }] }}>
          <View style={{ alignItems: "center", paddingTop: 10, paddingBottom: 12 }}>
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 4,
                backgroundColor: HERCOM_COLORS.border,
              }}
            />
          </View>
          <View
            onLayout={(event) => {
              const next = Math.round(event.nativeEvent.layout.height);
              if (next !== contentHeight) {
                setContentHeight(next);
              }
            }}
          >
            {children}
          </View>
        </Animated.View>
      </Animated.ScrollView>
    </Animated.View>
  );
}
