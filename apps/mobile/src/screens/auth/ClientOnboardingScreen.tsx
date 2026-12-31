import { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MobilityCtaButton } from "../../components/MobilityCtaButton";
import { PASSENGER_AUTH_FIGMA } from "../../constants/passengerAuthFigma";
import { HERCOM_COLORS, MOBILITY, POPPINS } from "../../constants/theme";
import { Onboard1FigmaSlide } from "./onboard/Onboard1FigmaSlide";
import { Onboard3FigmaSlide } from "./onboard/Onboard3FigmaSlide";

type Slide = {
  id: string;
  illustration: ImageSourcePropType;
  title: string;
  body: string;
  cta: string;
};

const SLIDES: Slide[] = [
  {
    id: "1",
    illustration: require("../../../assets/images/onboarding/onboard-1-illus.png"),
    title: "Tomar y manejar no es una anécdota",
    body: "Si vas a beber no tomes el volante. Un chofer para remplazo te llevará de regreso con tu familia en la comodidad de tu propio vehículo.",
    cta: "Siguiente",
  },
  {
    id: "2",
    illustration: require("../../../assets/images/onboarding/onboard-2-illus.png"),
    title: "No arriesgues tu vehículo, tu salud, tu libertad",
    body: "Accidentes, depósito, multas y cárcel son el precio de manejar después de beber. Pide un chofer para remplazo y vuelve a casa en tu auto.",
    cta: "Siguiente",
  },
  {
    id: "3",
    illustration: require("../../../assets/images/onboarding/onboard-3-illus.png"),
    title: "Económico, fácil, rápido",
    body: "Pide un chofer para remplazo en pocos pasos desde la app, con tarifas super accesibles. Si tienes dudas nuestro soporte está disponible 24 x 7.",
    cta: "Comenzar",
  },
];

type ClientOnboardingScreenProps = {
  onComplete: () => void;
};

export function ClientOnboardingScreen({ onComplete }: ClientOnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);

  const finish = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const onPrimary = useCallback(() => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
      return;
    }
    void finish();
  }, [finish, index]);

  const renderItem: ListRenderItem<Slide> = useCallback(
    ({ item }) => {
      if (item.id === "1") {
        return (
          <View style={{ width, flex: 1 }}>
            <Onboard1FigmaSlide onSkip={finish} onNext={onPrimary} />
          </View>
        );
      }
      if (item.id === "3") {
        return (
          <View style={{ width, flex: 1 }}>
            <Onboard3FigmaSlide onSkip={finish} onNext={onPrimary} />
          </View>
        );
      }
      return (
        <View style={[styles.page, { width }]}>
          <View style={styles.illusWell}>
            <Image source={item.illustration} style={styles.illus} resizeMode="contain" />
          </View>
          <View style={styles.dotsInline} accessibilityRole="tablist">
            {SLIDES.map((slide, dotIndex) => (
              <View
                key={slide.id}
                accessibilityRole="tab"
                accessibilityState={{
                  selected: dotIndex === Number(item.id) - 1,
                }}
                style={[
                  styles.dot,
                  dotIndex === Number(item.id) - 1 ? styles.dotActive : null,
                ]}
              />
            ))}
          </View>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body}>{item.body}</Text>
        </View>
      );
    },
    [finish, onPrimary, width],
  );

  const onScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(event.nativeEvent.contentOffset.x / width);
      if (next >= 0 && next < SLIDES.length) {
        setIndex(next);
      }
    },
    [width],
  );

  const ctaLabel = SLIDES[index]?.cta ?? "Siguiente";
  const viewability = useMemo(() => ({ itemVisiblePercentThreshold: 60 }), []);

  const figmaSlide = index === 0 || index === 2;

  return (
    <View
      style={[
        styles.root,
        figmaSlide
          ? { backgroundColor: PASSENGER_AUTH_FIGMA.canvas }
          : { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {!figmaSlide ? (
        <Pressable
          onPress={() => void finish()}
          hitSlop={12}
          style={styles.skipWrap}
          accessibilityRole="button"
          accessibilityLabel="Omitir introducción"
        >
          <Text style={styles.skip}>Omitir</Text>
        </Pressable>
      ) : null}

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        viewabilityConfig={viewability}
        onScrollToIndexFailed={({ index: i }) => {
          listRef.current?.scrollToOffset({ offset: i * width, animated: true });
        }}
        style={styles.list}
      />

      {!figmaSlide ? (
        <View style={styles.footer}>
          <MobilityCtaButton label={ctaLabel} onPress={onPrimary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MOBILITY.canvas,
  },
  skipWrap: {
    alignSelf: "flex-end",
    paddingHorizontal: MOBILITY.space.screen,
    paddingVertical: 8,
  },
  skip: {
    fontFamily: POPPINS.medium,
    fontSize: MOBILITY.type.body,
    color: HERCOM_COLORS.textMuted,
  },
  list: { flex: 1 },
  page: {
    paddingHorizontal: MOBILITY.space.screen,
  },
  illusWell: {
    minHeight: 280,
    borderRadius: MOBILITY.radius.card,
    backgroundColor: HERCOM_COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    overflow: "hidden",
  },
  illus: {
    width: "100%",
    height: 256,
  },
  dotsInline: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    marginBottom: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: HERCOM_COLORS.border,
  },
  dotActive: {
    width: 22,
    backgroundColor: HERCOM_COLORS.primary,
  },
  title: {
    marginTop: 16,
    fontFamily: POPPINS.bold,
    fontSize: MOBILITY.type.headline,
    lineHeight: 34,
    color: HERCOM_COLORS.text,
    textAlign: "center",
  },
  body: {
    marginTop: 12,
    fontFamily: POPPINS.regular,
    fontSize: MOBILITY.type.body,
    lineHeight: 22,
    color: HERCOM_COLORS.textSecondary,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: MOBILITY.space.screen,
    paddingVertical: 12,
  },
});