import { useRef, type ReactNode } from "react";
import {
  Animated,
  Platform,
  ScrollView,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SHEET_SHADOW } from "../ui";
import { HERCOM_COLORS, UBER_RADIUS } from "../../constants/theme";

type HomeScrollSheetProps = {
  /** Alto visible al abrir la pantalla; el resto del mapa queda libre. */
  collapsedHeight: number;
  /** Distancia desde arriba de la pantalla cuando el panel cubre el mapa. */
  expandedTop: number;
  bottomInset: number;
  children: ReactNode;
};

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
  const fullHeight = Math.max(collapsedHeight, screenHeight - expandedTop);
  const travel = fullHeight - collapsedHeight;
  const range = Math.max(travel, 1);
  /** En Android, native driver + mapa debajo puede cerrar la app al animar el panel. */
  const useNativeDriver = Platform.OS !== "android";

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
          backgroundColor: HERCOM_COLORS.white,
          borderTopLeftRadius: UBER_RADIUS.sheet,
          borderTopRightRadius: UBER_RADIUS.sheet,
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
          minHeight: fullHeight + travel,
          paddingBottom: travel + bottomInset + 32,
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver },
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
          {children}
        </Animated.View>
      </Animated.ScrollView>
    </Animated.View>
  );
}
