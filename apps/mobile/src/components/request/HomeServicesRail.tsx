import { Image, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { HERCOM_COLORS, POPPINS } from "../../constants/theme";
import { SERVICE_PHOTOS } from "../../constants/homeAssets";
import { ArrowRightGlyph, ChevronRightGlyph } from "./RouteIcons";

const SERVICE_CARD_WIDTH = 164;
const SERVICE_PHOTO_HEIGHT = 112;

type HomeService = {
  key: string;
  title: string;
  audience: string;
  slug: string;
  photo: string;
};

const HOME_SERVICES: HomeService[] = [
  {
    key: "seguro",
    title: "Chofer Seguro",
    audience: "Para empresarios",
    slug: "chofer-seguro",
    photo: SERVICE_PHOTOS.seguro,
  },
  {
    key: "corporativo",
    title: "Chofer Corporativo",
    audience: "Para empresas",
    slug: "chofer-corporativo",
    photo: SERVICE_PHOTOS.corporativo,
  },
  {
    key: "premium",
    title: "Chofer Premium",
    audience: "Para personas",
    slug: "chofer-premium",
    photo: SERVICE_PHOTOS.premium,
  },
  {
    key: "flota",
    title: "Chofer de Flota",
    audience: "Vehículos especiales",
    slug: "chofer-de-flota",
    photo: SERVICE_PHOTOS.flota,
  },
];

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  android: { elevation: 2 },
  default: {},
});

function ServiceCard({
  service,
  onPress,
}: {
  service: HomeService;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${service.title}, ${service.audience}`}
      accessibilityHint="Ver el servicio y contactar a un ejecutivo"
      style={({ pressed }) => ({
        width: SERVICE_CARD_WIDTH,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View
        style={{
          borderRadius: 18,
          backgroundColor: HERCOM_COLORS.white,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          ...CARD_SHADOW,
        }}
      >
        <View
          style={{
            height: SERVICE_PHOTO_HEIGHT,
            borderTopLeftRadius: 17,
            borderTopRightRadius: 17,
            overflow: "hidden",
            backgroundColor: HERCOM_COLORS.surfaceMuted,
          }}
        >
          <Image
            source={{ uri: service.photo }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            style={{ width: "100%", height: "100%" }}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 14,
                lineHeight: 19,
                color: HERCOM_COLORS.text,
              }}
            >
              {service.title}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: POPPINS.regular,
                fontSize: 12,
                lineHeight: 16,
                color: HERCOM_COLORS.textMuted,
              }}
            >
              {service.audience}
            </Text>
          </View>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: HERCOM_COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowRightGlyph size={16} color={HERCOM_COLORS.white} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function HomeServicesRail({
  commercialBaseUrl,
  horizontalPadding,
}: {
  commercialBaseUrl: string;
  horizontalPadding: number;
}) {
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text
          style={{
            fontFamily: POPPINS.bold,
            fontSize: 18,
            lineHeight: 24,
            color: HERCOM_COLORS.text,
          }}
        >
          Nuestros servicios
        </Text>
        <Pressable
          onPress={() => {
            void Linking.openURL(`${commercialBaseUrl}/servicios`);
          }}
          accessibilityRole="link"
          accessibilityLabel="Ver todos los servicios"
          hitSlop={10}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 2,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text
            style={{
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              color: HERCOM_COLORS.primary,
            }}
          >
            Ver todo
          </Text>
          <ChevronRightGlyph size={16} color={HERCOM_COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={SERVICE_CARD_WIDTH + 12}
        style={{ marginHorizontal: -horizontalPadding }}
        contentContainerStyle={{
          gap: 12,
          paddingHorizontal: horizontalPadding,
          paddingBottom: 6,
        }}
      >
        {HOME_SERVICES.map((service) => (
          <ServiceCard
            key={service.key}
            service={service}
            onPress={() => {
              void Linking.openURL(`${commercialBaseUrl}/servicios/${service.slug}`);
            }}
          />
        ))}
      </ScrollView>
    </View>
  );
}
