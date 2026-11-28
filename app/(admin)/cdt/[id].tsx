import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { Colors } from '@/constants/Colors';
import { getCursoDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import { getSession } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CdtDetalleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const idParam = params.id;
  const idTexto = Array.isArray(idParam) ? idParam[0] : idParam;
  const id = Number(idTexto);

  const [cdt, setCdt] = useState<CursoDivisionTurno | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargarCdt = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setError('No se indicó un CDT válido.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const session = await getSession();

      if (!session || session.rol !== 'administrador') {
        router.replace('/login');
        return;
      }

      setCdt(await getCursoDivisionTurno(id));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setError('No tenés permisos para ver este CDT.');
          return;
        }
        if (err.status === 404) {
          setError('CDT no encontrado.');
          return;
        }
      }

      setError(mensajeDeError(err, 'No se pudo cargar el detalle del CDT.'));
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      cargarCdt();
    }, [cargarCdt])
  );

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detalle de CDT</Text>
          <TouchableOpacity
            onPress={() => router.push({
              pathname: '/(admin)/cdt/[id]/editar' as any,
              params: { id: idTexto },
            })}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons name="edit" size={22} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialIcons name="error-outline" size={40} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={cargarCdt}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : cdt ? (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.perfil}>
              <View style={styles.avatar}>
                <MaterialIcons name="domain" size={40} color={Colors.white} />
              </View>
              <Text style={styles.titulo}>{`${cdt.curso}° ${cdt.division}`}</Text>
              <View style={styles.turnoChip}>
                <Text style={styles.turnoChipText}>{`Turno ${cdt.turno}`}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Información del CDT</Text>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Curso</Text>
                <Text style={styles.filaValue}>{cdt.curso}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>División</Text>
                <Text style={styles.filaValue}>{cdt.division}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Turno</Text>
                <Text style={styles.filaValue}>{cdt.turno}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Capacidad máxima</Text>
                <Text style={styles.filaValue}>{`${cdt.capacidad_maxima} alumnos`}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>ID</Text>
                <Text style={[styles.filaValue, styles.idValue]} selectable>
                  {cdt.id}
                </Text>
              </View>
            </View>

            <PrimaryButton
              title="Ver materias del CDT"
              onPress={() => router.push({
                pathname: '/(admin)/cdt/[id]/materias' as any,
                params: {
                  id: idTexto,
                  curso: cdt.curso,
                  division: cdt.division,
                  turno: cdt.turno,
                },
              })}
            />
          </ScrollView>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceVariant,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.neutral },
  centerContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32, gap: 12,
  },
  errorText: { fontSize: 14, color: Colors.secondary, textAlign: 'center' },
  retryButton: {
    marginTop: 8, backgroundColor: Colors.primary, paddingHorizontal: 20,
    paddingVertical: 10, borderRadius: 8,
  },
  retryButtonText: { color: Colors.white, fontWeight: '600', fontSize: 14 },
  scrollContent: { padding: 16, gap: 16 },
  perfil: { alignItems: 'center', paddingVertical: 16 },
  avatar: {
    width: 88, height: 88, borderRadius: 44, alignItems: 'center',
    justifyContent: 'center', marginBottom: 12, backgroundColor: Colors.primary,
  },
  titulo: { fontSize: 22, fontWeight: '800', color: Colors.neutral, textAlign: 'center' },
  turnoChip: {
    marginTop: 8, backgroundColor: `${Colors.primary}15`, paddingHorizontal: 12,
    paddingVertical: 4, borderRadius: 20,
  },
  turnoChipText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  infoCard: {
    backgroundColor: Colors.white, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colors.surfaceVariant,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.neutral, marginBottom: 12 },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.surfaceVariant,
  },
  filaLabel: { fontSize: 13, color: Colors.secondary, marginRight: 16 },
  filaValue: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.neutral, textAlign: 'right' },
  idValue: { fontSize: 11, color: Colors.secondary },
});
