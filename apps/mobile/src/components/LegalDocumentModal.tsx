import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LEGAL_AUDIENCE_LABELS,
  type LegalAudienceGroup,
  type LegalDocument,
  type LegalSection,
} from "@proyecto/legal";
import { MOBILITY, POPPINS } from "../constants/theme";

type LegalDocumentModalProps = {
  visible: boolean;
  title: string;
  body?: string;
  document?: LegalDocument;
  onClose: () => void;
};

function partitionByAudience(sections: LegalSection[]) {
  if (!sections.some((section) => section.group)) return null;

  const order: LegalAudienceGroup[] = ["cliente", "chofer"];
  const buckets = new Map<LegalAudienceGroup, LegalSection[]>();

  for (const section of sections) {
    const group = section.group ?? "cliente";
    const list = buckets.get(group) ?? [];
    list.push(section);
    buckets.set(group, list);
  }

  return order
    .filter((group) => buckets.has(group))
    .map((group) => ({
      group,
      label: LEGAL_AUDIENCE_LABELS[group],
      sections: buckets.get(group)!,
    }));
}

function LegalSectionBlock({ section }: { section: LegalSection }) {
  return (
    <View
      style={{
        marginTop: 12,
        backgroundColor: MOBILITY.surface,
        borderRadius: MOBILITY.radius.card,
        borderWidth: 1,
        borderColor: MOBILITY.border,
        padding: 16,
      }}
    >
      <Text
        style={{
          fontFamily: POPPINS.semibold,
          fontSize: 16,
          lineHeight: 22,
          color: MOBILITY.ink,
        }}
      >
        {section.title}
      </Text>
      {section.blocks.map((block, index) => {
        if (block.kind === "callout") {
          return (
            <View
              key={index}
              style={{
                marginTop: 12,
                borderRadius: MOBILITY.radius.control,
                backgroundColor: "#EEF4FE",
                paddingHorizontal: 12,
                paddingVertical: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.medium,
                  fontSize: 14,
                  lineHeight: 20,
                  color: MOBILITY.ink,
                }}
              >
                {block.text}
              </Text>
            </View>
          );
        }
        if (block.kind === "p") {
          return (
            <Text
              key={index}
              style={{
                marginTop: 10,
                fontFamily: POPPINS.regular,
                fontSize: 15,
                lineHeight: 22,
                color: MOBILITY.ink,
              }}
            >
              {block.text}
            </Text>
          );
        }
        return (
          <View key={index} style={{ marginTop: 8 }}>
            {block.items.map((item) => (
              <Text
                key={item}
                style={{
                  marginTop: 6,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 22,
                  color: MOBILITY.ink,
                }}
              >
                {`• ${item}`}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}

/** Lectura de términos, privacidad y autorizaciones, en el lienzo de la cuenta. */
export function LegalDocumentModal({
  visible,
  title,
  body,
  document,
  onClose,
}: LegalDocumentModalProps) {
  const insets = useSafeAreaInsets();
  const audienceBlocks = document ? partitionByAudience(document.sections) : null;
  const heading = document?.title ?? title;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: MOBILITY.canvas,
          paddingTop: insets.top + 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingBottom: 12,
          }}
        >
          <Text
            style={{
              flex: 1,
              paddingRight: 12,
              fontFamily: POPPINS.semibold,
              fontSize: 22,
              lineHeight: 28,
              color: MOBILITY.ink,
            }}
          >
            {heading}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: MOBILITY.accent,
              }}
            >
              Cerrar
            </Text>
          </Pressable>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 28,
          }}
        >
          {document ? (
            <View>
              <Text
                style={{
                  fontFamily: POPPINS.medium,
                  fontSize: 13,
                  lineHeight: 18,
                  color: MOBILITY.muted,
                }}
              >
                {`Actualizado: ${document.updated}`}
              </Text>
              <Text
                style={{
                  marginTop: 10,
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 22,
                  color: MOBILITY.ink,
                }}
              >
                {document.lead}
              </Text>
              {audienceBlocks
                ? audienceBlocks.map((block) => (
                    <View key={block.group}>
                      <Text
                        style={{
                          marginTop: 20,
                          marginBottom: 4,
                          paddingHorizontal: 4,
                          fontFamily: POPPINS.semibold,
                          fontSize: 13,
                          lineHeight: 16,
                          color: MOBILITY.muted,
                        }}
                      >
                        {block.label}
                      </Text>
                      {block.sections.map((section) => (
                        <LegalSectionBlock key={section.id} section={section} />
                      ))}
                    </View>
                  ))
                : document.sections.map((section) => (
                    <LegalSectionBlock key={section.id} section={section} />
                  ))}
            </View>
          ) : (
            <View
              style={{
                backgroundColor: MOBILITY.surface,
                borderRadius: MOBILITY.radius.card,
                borderWidth: 1,
                borderColor: MOBILITY.border,
                padding: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: POPPINS.regular,
                  fontSize: 15,
                  lineHeight: 22,
                  color: MOBILITY.ink,
                }}
              >
                {body}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
