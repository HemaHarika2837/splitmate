import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { setDialogListener, type DialogRequest } from '@/lib/dialogs';
import { colors, font, radius, spacing } from '@/lib/theme';
import { Button } from './ui';

/** Renders confirm()/notify() requests as a centred card. Mount once at the app root. */
export function DialogHost() {
  const [req, setReq] = useState<DialogRequest | null>(null);

  useEffect(() => {
    setDialogListener((r) => setReq(r));
    return () => setDialogListener(null);
  }, []);

  if (!req) return null;
  const close = (ok: boolean) => {
    setReq(null);
    req.resolve(ok);
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(false)}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(11,31,58,0.45)', justifyContent: 'center', padding: spacing.xl }}
        onPress={() => close(false)}
      >
        <Pressable
          onPress={() => {}}
          accessibilityRole="alert"
          style={{
            backgroundColor: colors.white,
            borderRadius: radius.xl,
            padding: spacing.xl,
            width: '100%',
            maxWidth: 420,
            alignSelf: 'center',
          }}
        >
          <Text style={font.h2}>{req.title}</Text>
          {req.message ? <Text style={[font.body, { color: colors.textMuted, marginTop: 8, lineHeight: 21 }]}>{req.message}</Text> : null}
          <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl }}>
            {req.cancelLabel ? (
              <Button title={req.cancelLabel} variant="ghost" onPress={() => close(false)} style={{ flex: 1 }} />
            ) : null}
            <Button
              title={req.confirmLabel}
              variant={req.destructive ? 'danger' : 'primary'}
              onPress={() => close(true)}
              style={{ flex: 1 }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
