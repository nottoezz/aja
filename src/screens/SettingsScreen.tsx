import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Animated,
} from 'react-native';
import { APP_CONFIG } from '../config/appConfig';
import ParentalGateModal from '../components/ParentalGateModal';

const ANNA_BOSCH_YOUTUBE_URL = 'https://www.youtube.com/@annabosch3695';
const EDU_FONT_URL = 'https://edu-font.co.za';

interface SettingsScreenProps {
  navigation: any;
}

const SettingsScreen: React.FC<SettingsScreenProps> = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const [gateVisible, setGateVisible] = useState(false);
  const pendingUrl = useRef<{ url: string; label: string } | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const openUrl = async (url: string, label: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', `Unable to open ${label}. Please check the URL.`);
      }
    } catch {
      Alert.alert('Error', `Failed to open ${label}. Please try again later.`);
    }
  };

  const requestExternalLink = (url: string, label: string) => {
    pendingUrl.current = { url, label };
    setGateVisible(true);
  };

  const handleGateSuccess = () => {
    setGateVisible(false);
    const pending = pendingUrl.current;
    pendingUrl.current = null;
    if (pending) {
      void openUrl(pending.url, pending.label);
    }
  };

  const handleGateCancel = () => {
    setGateVisible(false);
    pendingUrl.current = null;
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.container}>
        <Animated.View
          style={[
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.section}>
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeTitle}>About this release</Text>
              <Text style={styles.noticeText}>
                You are using version {APP_CONFIG.version} of Klinkende Klanke. Content and
                features may be updated in future releases.
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Legal</Text>
            <View style={styles.linkContainer}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() =>
                  requestExternalLink(APP_CONFIG.privacyPolicyUrl, 'Privacy Policy')
                }
                activeOpacity={0.7}
              >
                <Text style={styles.linkText}>Privacy Policy</Text>
                <Text style={styles.linkArrow}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.linkButton, styles.linkButtonLast]}
                onPress={() => requestExternalLink(APP_CONFIG.termsOfUseUrl, 'Terms of Use')}
                activeOpacity={0.7}
              >
                <Text style={styles.linkText}>Terms of Use</Text>
                <Text style={styles.linkArrow}>›</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.legalHint}>
              External links require a grown-up to press and hold to continue.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <View style={styles.infoContainer}>
              <Text style={styles.infoLabel}>App Version</Text>
              <Text style={styles.infoValue}>{APP_CONFIG.version}</Text>
            </View>
            <View style={styles.infoContainer}>
              <Text style={styles.infoLabel}>App Name</Text>
              <Text style={styles.infoValue}>{APP_CONFIG.name}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Credits</Text>
            <View style={styles.creditContainer}>
              <Text style={styles.creditText}>
                Special thanks to <Text style={styles.creditName}>Anna A Bosch</Text> for creating
                the songs to make the app possible.
              </Text>
              <TouchableOpacity
                onPress={() =>
                  requestExternalLink(ANNA_BOSCH_YOUTUBE_URL, 'Anna A Bosch YouTube')
                }
                activeOpacity={0.7}
              >
                <Text style={styles.creditLink}>Visit YouTube Channel ›</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.creditContainer}>
              <Text style={styles.creditText}>
                Special thanks to <Text style={styles.creditName}>Edu-Font</Text> for allowing use
                of their fonts in our app.
              </Text>
              <TouchableOpacity
                onPress={() => requestExternalLink(EDU_FONT_URL, 'Edu-Font')}
                activeOpacity={0.7}
              >
                <Text style={styles.creditLink}>Visit edu-font.co.za ›</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      <ParentalGateModal
        visible={gateVisible}
        onCancel={handleGateCancel}
        onSuccess={handleGateSuccess}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F0F4F8',
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  noticeBanner: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#F39C12',
  },
  noticeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
    fontFamily: 'EduAidBold',
  },
  noticeText: {
    fontSize: 16,
    color: '#34495E',
    lineHeight: 22,
    fontFamily: 'EduAidSolid',
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 16,
    fontFamily: 'EduAidBold',
  },
  linkContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  linkButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  linkButtonLast: {
    borderBottomWidth: 0,
  },
  linkText: {
    fontSize: 18,
    color: '#4A90E2',
    fontFamily: 'EduAidSolid',
  },
  linkArrow: {
    fontSize: 24,
    color: '#4A90E2',
    fontFamily: 'EduAidBold',
  },
  legalHint: {
    marginTop: 10,
    fontSize: 14,
    color: '#7F8C8D',
    fontFamily: 'EduAidSolid',
  },
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  infoLabel: {
    fontSize: 16,
    color: '#7F8C8D',
    fontFamily: 'EduAidSolid',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    fontFamily: 'EduAidBold',
  },
  creditContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  creditText: {
    fontSize: 16,
    color: '#34495E',
    lineHeight: 24,
    marginBottom: 12,
    fontFamily: 'EduAidSolid',
  },
  creditName: {
    fontWeight: 'bold',
    color: '#2C3E50',
    fontFamily: 'EduAidBold',
  },
  creditLink: {
    fontSize: 16,
    color: '#4A90E2',
    fontFamily: 'EduAidSolid',
  },
});

export default SettingsScreen;
