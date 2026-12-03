import Svg, { Circle, Path } from "react-native-svg";

type GlyphProps = {
  size?: number;
  color?: string;
};

/** Busto simple, trazo redondo. */
export function PersonGlyph({ size = 22, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="3.15" stroke={color} strokeWidth={1.8} />
      <Path
        d="M5.2 19.4c.7-3.35 3.15-5.15 6.8-5.15s6.1 1.8 6.8 5.15"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SearchGlyph({ size = 22, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="6.25" stroke={color} strokeWidth={1.8} />
      <Path
        d="M16 16.5L20 20.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CloseGlyph({ size = 18, color = "#64748B" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6L6 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Mapa plegado con pin (elegir en mapa), no icono de foto. */
export function MapGlyph({ size = 22, color = "#0B70FE" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3.2 3.4 5.8v14.6L9 17.8l6 2.6 5.6-2.4V5.8L15 3.2 9 5.6V3.2z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Path
        d="M9 5.6v12.2M15 3.2v17"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <Path
        d="M12 8.2a2.35 2.35 0 110 4.7 2.35 2.35 0 010-4.7z"
        fill={color}
      />
      <Path
        d="M12 12.9v2.6"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function HomeGlyph({ size = 20, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.6L12 4l8 6.6V20a1 1 0 01-1 1h-5.2v-6.2H10.2V21H5a1 1 0 01-1-1v-9.4z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Reloj para destinos recientes (estilo Waze). */
export function ClockGlyph({ size = 20, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="8.25" stroke={color} strokeWidth={1.7} />
      <Path
        d="M12 7.5v4.6l3 1.8"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PinGlyph({ size = 20, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21s6.2-4.9 6.2-9.6a6.2 6.2 0 10-12.4 0C5.8 16.1 12 21 12 21z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="11.2" r="2" stroke={color} strokeWidth={1.7} />
    </Svg>
  );
}

export function StarGlyph({
  size = 20,
  color = "#0F172A",
  filled = false,
}: GlyphProps & { filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.8l2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.6l-5 2.65.95-5.6L3.9 9.7l5.6-.8L12 3.8z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
        fill={filled ? color : "none"}
      />
    </Svg>
  );
}

export function ArrowRightGlyph({ size = 20, color = "#FFFFFF" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DotsGlyph({ size = 20, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="5.5" cy="12" r="1.8" fill={color} />
      <Circle cx="12" cy="12" r="1.8" fill={color} />
      <Circle cx="18.5" cy="12" r="1.8" fill={color} />
    </Svg>
  );
}

export function ChevronRightGlyph({ size = 18, color = "#0F172A" }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6l6 6-6 6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
