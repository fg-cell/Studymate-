import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { persistBytes, readUriBytes } from '@/services/fileStorage';
import { EMPTY_PROFILE, loadProfile, saveProfile } from '@/services/profile';
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { Profile } from '@/types';

export default function ProfileEditScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    let active = true;
    loadProfile(uid)
      .then((loaded) => {
        if (active) setProfile(loaded);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid]);

  const update = (field: keyof Profile, value: string | undefined) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const onPickPhoto = async () => {
    setError('');
    setPicking(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show('Photo permission denied. Allow photo access to pick an image.', 'error');
        return;
      }
      const outcome = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (outcome.canceled || !outcome.assets?.length) return;

      const asset = outcome.assets[0];
      const bytes = await readUriBytes(asset.uri);
      const mimeType = asset.mimeType || 'image/jpeg';
      const key = `avatar_${uid ?? 'local'}`;
      const stored = await persistBytes(key, bytes, mimeType, `${key}.jpg`);
      update('photoUri', stored.uri);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Could not use this photo.', 'error');
    } finally {
      setPicking(false);
    }
  };

  const onSave = async () => {
    setError('');
    setSyncMessage('');
    if (profile.displayName.trim().length > 80) {
      setError('Keep your name under 80 characters.');
      return;
    }
    setSaving(true);
    try {
      // Local save happens first inside saveProfile, so the edit is never lost.
      const result = await saveProfile(uid, profile);
      setSyncMessage(result.message);
      toast.show(result.message, result.synced ? 'success' : 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen tabInset={false}>
      <PageHeader title="Edit profile" subtitle="Photo, name and study details" />

      {loading ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Loading profile…
          </AppText>
        </Card>
      ) : (
        <Card style={styles.card}>
          <View style={styles.photoRow}>
            {profile.photoUri ? (
              <Image source={{ uri: profile.photoUri }} style={styles.photo} contentFit="cover" />
            ) : (
              <View style={[styles.photo, styles.photoFallback, { backgroundColor: colors.primarySoft }]}>
                <AnimatedIcon name="camera-outline" size={26} color={colors.primary} />
              </View>
            )}
            <View style={styles.photoButtons}>
              <Button
                title={picking ? 'Choosing photo…' : 'Choose photo'}
                icon="images-outline"
                variant="secondary"
                size="sm"
                fullWidth={false}
                disabled={picking}
                onPress={onPickPhoto}
              />
              {profile.photoUri ? (
                <Button
                  title="Remove photo"
                  icon="trash-outline"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  onPress={() => update('photoUri', undefined)}
                />
              ) : null}
            </View>
          </View>

          <InputField
            label="Display name"
            value={profile.displayName}
            onChangeText={(value) => update('displayName', value)}
            placeholder="Your full name"
          />
          <InputField
            label="University"
            value={profile.university}
            onChangeText={(value) => update('university', value)}
            placeholder="e.g. University of Lagos"
          />
          <InputField
            label="Department"
            value={profile.department}
            onChangeText={(value) => update('department', value)}
            placeholder="e.g. Computer Science"
          />
          <View style={styles.row}>
            <InputField
              label="Level"
              value={profile.level}
              onChangeText={(value) => update('level', value)}
              placeholder="e.g. 200"
              containerStyle={styles.flex}
            />
            <InputField
              label="Semester"
              value={profile.semester}
              onChangeText={(value) => update('semester', value)}
              placeholder="e.g. 1"
              containerStyle={styles.flex}
            />
          </View>

          {error ? (
            <AppText variant="caption" color={colors.danger}>
              {error}
            </AppText>
          ) : null}
          {syncMessage ? (
            <View style={[styles.messageBox, { backgroundColor: colors.primarySoft }]}>
              <AnimatedIcon name="information-circle-outline" size={16} color={colors.primary} />
              <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
                {syncMessage}
              </AppText>
            </View>
          ) : null}

          <Button title="Save profile" icon="checkmark-outline" loading={saving} onPress={onSave} />
          <AppText variant="caption" color={colors.textMuted}>
            StudyMate saves your edit on this device first, then syncs it to your cloud account when possible.
          </AppText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  flex: { flex: 1 },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: Radius.pill,
  },
  photoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoButtons: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
});
