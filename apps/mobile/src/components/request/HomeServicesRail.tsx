import {
  Image,
  type ImageSourcePropType,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  BLUE_ROLES,
  ELEVATION,
  HERCOM_COLORS,
  ICON,
  POPPINS,
  RADIUS,
} from "../../constants/theme";
import { SERVICE_PHOTOS } from "../../constants/homeAssets";
import { ArrowRightGlyph } from "./RouteIcons";

const SERVICE_CARD_WIDTH = 164;
/** 4:3 como el bloque comercial de hercom.pe; evita recortar chofer o cliente. */
const SERVICE_PHOTO_HEIGHT = 123;

type HomeService = {
  key: string;
  title: string;
  slug: string;
  photo: ImageSourcePropType;
};

const HOME_SERVICES: HomeService[] = [
  {
    key: "premium",
    title: "Chofer Premium",
    slug: "chofer-premium",
    photo: SERVICE_PHOTOS.premium,
  },
  {
    key: "corporativo",
    title: "Chofer Corporativo",
    slug: "chofer-corporativo",
    photo: SERVICE_PHOTOS.corporativo,
  },
  {
    key: "seguro",
    title: "Chofer Seguro",
    slug: "chofer-seguro",
    photo: SERVICE_PHOTOS.seguro,
  },
  {
    key: "flota",
    title: "Chofer de Flota",
    slug: "chofer-de-flota",
    photo: SERVICE_PHOTOS.flota,
  },
];

function ServiceCard({
  service,
  onPress,
}: {
  service: HomeService;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={service.title}
      accessibilityHint="Ver el servicio y contactar a un ejecutivo"
      style={{ width: SERVICE_CARD_WIDTH }}
    >
      <View
        style={{
          borderRadius: RADIUS.card,
          backgroundColor: HERCOM_COLORS.white,
          borderWidth: 1,
          borderColor: HERCOM_COLORS.border,
          ...ELEVATION.card,
        }}
      >
        <View
          style={{
            height: SERVICE_PHOTO_HEIGHT,
            // Radio interior = exterior − borde, para que la foto no asome por la esquina.
            borderTopLeftRadius: RADIUS.card - 1,
            borderTopRightRadius: RADIUS.card - 1,
            overflow: "hidden",
            backgroundColor: HERCOM_COLORS.surfaceMuted,
          }}
        >
          <Image
            source={service.photo}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            style={{ width: "100%", height: "100%" }}
          />
        </View>
        <View
          style={{
            minHeight: 58,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <Text
            numberOfLines={2}
            style={{
              flex: 1,
              fontFamily: POPPINS.semibold,
              fontSize: 14,
              lineHeight: 18,
              color: HERCOM_COLORS.text,
            }}
          >
            {service.title}
          </Text>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: BLUE_ROLES.action,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowRightGlyph size={ICON.size.sm} color={BLUE_ROLES.onAction} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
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

      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={SERVICE_CARD_WIDTH + 12}
        style={{ marginHorizontal: -horizontalPadding, marginBottom: -8 }}
        contentContainerStyle={{
          gap: 12,
          paddingHorizontal: horizontalPadding,
          // Aire para que la sombra de las tarjetas no se recorte en Android.
          paddingTop: 4,
          paddingBottom: 14,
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
