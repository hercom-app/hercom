import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LEGAL_AUDIENCE_LABELS,
  type LegalAudienceGroup,
  type LegalDocument,
  type LegalSection,
} from "@proyecto/legal";
import { TacticalLabel, TacticalText, TacticalTitle } from "./tactical";
import { TACTICAL_BORDER, TACTICAL_COLORS } from "../constants/theme";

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
    <View className="mt-6">
      <TacticalTitle size={16}>{section.title}</TacticalTitle>
      {section.blocks.map((block, index) => {
        if (block.kind === "callout") {
          return (
            <View
              key={index}
              className="mt-3 rounded-xl px-3 py-3"
              style={{ backgroundColor: TACTICAL_COLORS.accent }}
            >
              <TacticalText
                size={13}
                className="font-semibold"
                style={{ color: "#FFFFFF" }}
              >
                {block.text}
              </TacticalText>
            </View>
          );
        }
        if (block.kind === "p") {
          return (
            <TacticalText key={index} size={13} tone="text" className="mt-2">
              {block.text}
            </TacticalText>
          );
        }
        return (
          <View key={index} className="mt-2">
            {block.items.map((item) => (
              <TacticalText
                key={item}
                size={13}
                tone="text"
                className="mt-1.5"
              >
                {`• ${item}`}
              </TacticalText>
            ))}
          </View>
        );
      })}
    </View>
  );
}

/** Modal de lectura para términos, privacidad y autorizaciones. */
export function LegalDocumentModal({
  visible,
  title,
  body,
  document,
  onClose,
}: LegalDocumentModalProps) {
  const insets = useSafeAreaInsets();
  const audienceBlocks = document ? partitionByAudience(document.sections) : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        className="flex-1"
        style={{
          backgroundColor: TACTICAL_COLORS.base,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 8,
        }}
      >
        <View
          className="mb-2 flex-row items-center justify-between px-5 pb-3"
          style={{
            borderBottomWidth: 1,
            borderBottomColor: TACTICAL_BORDER,
            backgroundColor: TACTICAL_COLORS.baseElevated,
          }}
        >
          <TacticalTitle size={17} className="flex-1 pr-3">
            {document?.title ?? title}
          </TacticalTitle>
          <TouchableOpacity onPress={onClose} hitSlop={12} className="px-2 py-1">
            <TacticalLabel tone="accent" size={10}>
              Cerrar
            </TacticalLabel>
          </TouchableOpacity>
        </View>
        <ScrollView
          className="flex-1 px-5"
          showsVerticalScrollIndicator
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          {document ? (
            <View className="pb-4">
              <TacticalLabel className="mt-4">
                {`Actualizado: ${document.updated}`}
              </TacticalLabel>
              <TacticalText size={13} tone="text" className="mt-3">
                {document.lead}
              </TacticalText>
              {audienceBlocks
                ? audienceBlocks.map((block, blockIndex) => (
                    <View
                      key={block.group}
                      className={blockIndex > 0 ? "mt-10" : ""}
                    >
                      <View
                        className="rounded-xl px-4 py-3"
                        style={{
                          backgroundColor: TACTICAL_COLORS.baseElevated,
                          borderWidth: 1,
                          borderColor: TACTICAL_BORDER,
                        }}
                      >
                        <TacticalLabel tone="accent" size={10}>
                          {block.label.toUpperCase()}
                        </TacticalLabel>
                      </View>
                      {block.sections.map((section) => (
                        <LegalSectionBlock
                          key={section.id}
                          section={section}
                        />
                      ))}
                    </View>
                  ))
                : document.sections.map((section) => (
                    <LegalSectionBlock key={section.id} section={section} />
                  ))}
            </View>
          ) : (
            <TacticalText size={13} tone="text" className="mt-2">
              {body}
            </TacticalText>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
