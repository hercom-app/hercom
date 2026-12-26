import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountScreenShell } from "../components/AccountScreenShell";
import { convexErrorMessage } from "../lib/convexErrorMessage";
import { MOBILITY, POPPINS } from "../constants/theme";

type SupportChatScreenProps = {
  onOpenMenu?: () => void;
  onBack?: () => void;
  /** Sin cabecera propia: la pone la pestaña que lo contiene. */
  embedded?: boolean;
  /** Texto con el que arranca la caja de mensaje. */
  initialDraft?: string;
};

type ChatMessage = {
  _id: string;
  body: string;
  createdAt: number;
  authorRole: "user" | "staff";
  isMine: boolean;
};

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

/** Chat de operaciones: el mensaje llega al panel interno de Hercom. */
export function SupportChatScreen({
  onOpenMenu,
  onBack,
  embedded = false,
  initialDraft = "",
}: SupportChatScreenProps) {
  const insets = useSafeAreaInsets();
  const messages = useQuery(api.support.listMyMessages);
  const sendMine = useMutation(api.support.sendMine);
  const markMineRead = useMutation(api.support.markMineRead);
  const markTypesAsRead = useMutation(api.notifications.markTypesAsRead);
  const [draft, setDraft] = useState(initialDraft);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    void markMineRead();
    void markTypesAsRead({ types: ["support_reply"] });
  }, [markMineRead, markTypesAsRead, messages?.length]);

  async function handleSend() {
    const body = draft.trim();
    if (body === "" || sending) {
      return;
    }
    setSending(true);
    setError(null);
    try {
      await sendMine({ body });
      setDraft("");
    } catch (sendError) {
      setError(convexErrorMessage(sendError));
    } finally {
      setSending(false);
    }
  }

  const rows = (messages ?? []) as ChatMessage[];
  const sendDisabled = sending || draft.trim() === "";

  const body = (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: MOBILITY.canvas }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
    >
      {messages === undefined ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={MOBILITY.accent} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          style={{ flex: 1, backgroundColor: MOBILITY.canvas }}
          data={rows}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 12,
            flexGrow: 1,
          }}
          onContentSizeChange={() => {
            if (rows.length > 0) {
              listRef.current?.scrollToEnd({ animated: true });
            }
          }}
          ListEmptyComponent={<View style={{ flex: 1 }} />}
          renderItem={({ item }) => {
            const mine = item.isMine;
            return (
              <View
                style={{
                  marginBottom: 8,
                  maxWidth: "82%",
                  alignSelf: mine ? "flex-end" : "flex-start",
                  borderRadius: MOBILITY.radius.control,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  backgroundColor: mine ? "#EEF4FE" : MOBILITY.surface,
                  borderWidth: mine ? 0 : 1,
                  borderColor: MOBILITY.border,
                }}
              >
                {!mine ? (
                  <Text
                    style={{
                      marginBottom: 2,
                      fontFamily: POPPINS.semibold,
                      fontSize: 12,
                      lineHeight: 16,
                      color: MOBILITY.muted,
                    }}
                  >
                    Hercom
                  </Text>
                ) : null}
                <Text
                  style={{
                    fontFamily: POPPINS.regular,
                    fontSize: 15,
                    lineHeight: 21,
                    color: MOBILITY.ink,
                  }}
                >
                  {item.body}
                </Text>
                <Text
                  style={{
                    marginTop: 4,
                    fontFamily: POPPINS.regular,
                    fontSize: 12,
                    lineHeight: 16,
                    color: MOBILITY.muted,
                  }}
                >
                  {formatTime(item.createdAt)}
                </Text>
              </View>
            );
          }}
        />
      )}

      {error !== null ? (
        <Text
          style={{
            paddingHorizontal: 16,
            paddingBottom: 4,
            fontFamily: POPPINS.medium,
            fontSize: 13,
            color: MOBILITY.danger,
          }}
        >
          {error}
        </Text>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          gap: 8,
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom:
            embedded || onBack !== undefined ? 10 : Math.max(insets.bottom, 10),
          borderTopWidth: 1,
          borderTopColor: MOBILITY.border,
          backgroundColor: MOBILITY.surface,
        }}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Escribe tu consulta…"
          placeholderTextColor="#94A3B8"
          multiline
          maxLength={1500}
          style={{
            flex: 1,
            maxHeight: 112,
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: MOBILITY.canvas,
            borderRadius: MOBILITY.radius.control,
            borderWidth: 1,
            borderColor: MOBILITY.border,
            fontFamily: POPPINS.regular,
            fontSize: 15,
            color: MOBILITY.ink,
          }}
        />
        <Pressable
          onPress={() => void handleSend()}
          disabled={sendDisabled}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={{
            minHeight: 44,
            justifyContent: "center",
            paddingHorizontal: 16,
            borderRadius: MOBILITY.radius.control,
            backgroundColor: MOBILITY.accent,
            opacity: sendDisabled ? 0.4 : 1,
          }}
        >
          {sending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              style={{
                fontFamily: POPPINS.semibold,
                fontSize: 15,
                color: "#FFFFFF",
              }}
            >
              Enviar
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );

  if (embedded) {
    return body;
  }

  return (
    <AccountScreenShell
      variant="passenger"
      title="Soporte"
      onOpenMenu={onOpenMenu}
      onBack={onBack}
    >
      {body}
    </AccountScreenShell>
  );
}
