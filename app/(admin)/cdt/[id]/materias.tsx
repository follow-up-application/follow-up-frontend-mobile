import { Colors } from '@/constants/Colors';
import {
  getCursoDivisionTurno,
  getMateriasByCursoDivisionTurno,
} from '@/services/cursoDivisionTurnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Materia } from '@/types/materia';
import { getSession } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type ParamValor = string | string[] | undefined;

function textoParametro(valor: ParamValor): string {
  if (Array.isArray(valor)) {
    return valor[0] ?? '';
  }

  return valor ?? '';
}

export default function MateriasCdtScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const idParam = params.id;
  const idTexto = Array.isArray(idParam) ? idParam[0] : idParam;
  const id = Number(idTexto);
  const cursoParam = textoParametro(params.curso);
  const divisionParam = textoParametro(params.division);
  const turnoParam = textoParametro(params.turno);

  const [materias, setMaterias] = useState<Materia[]>([]);
  const [cdt, setCdt] = useState<CursoDivisionTurno | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async (modo: 'initial' | 'refresh' = 'initial') => {
    if (!Number.isInteger(id) || id <= 0) {
      setError('No se indicó un CDT válido.');
      setLoading(false);
      return;
    }

    if (modo === 'refresh') setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const session = await getSession();

      if (!session || (session.rol !== 'administrador' && session.rol !== 'docente')) {
        router.replace('/login');
        return;
      }

      const [listaMaterias, datosCdt] = await Promise.all([
        getMateriasByCursoDivisionTurno(id),
        getCursoDivisionTurno(id).catch(() => null),
      ]);

      setMaterias(listaMaterias);
      setCdt(datosCdt);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setError('No tenés permisos para ver las materias de este CDT.');
          return;
        }
        if (err.status === 404) {
          setError('CDT no encontrado.');
          return;
        }
      }

      setError(mensajeDeError(err, 'No se pudo cargar las materias del CDT.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const etiquetaCdt = cdt
    ? `${cdt.curso}° ${cdt.division}`
    : [cursoParam && `${cursoParam}°`, divisionParam].filter(Boolean).join(' ') ||
      `CDT ${idTexto ?? ''}`;
  const turno = cdt?.turno || turnoParam;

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
          <Text style={styles.headerTitle}>Materias del CDT</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialIcons name="error-outline" size={40} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => cargar()}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={materias}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
            refreshing={refreshing}
            onRefresh={() => cargar('refresh')}
            ListHeaderComponent={
              <View style={styles.listHeader}>
                <View style={styles.cdtHeader}>
                  <View style={styles.avatar}>
                    <MaterialIcons name="domain" size={24} color={Colors.white} />
                  </View>
                  <View style={styles.cdtInfo}>
                    <Text style={styles.cdtNombre}>{etiquetaCdt}</Text>
                    {turno ? (
                      <Text style={styles.cdtTurno}>{`Turno ${turno}`}</Text>
                    ) : null}
                  </View>
                </View>
                <Text style={styles.contador}>
                  {materias.length}{' '}
                  {materias.length === 1 ? 'materia del CDT' : 'materias del CDT'}
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.iconBox}>
                  <MaterialIcons name="menu-book" size={24} color={Colors.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.nombre} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  <Text style={styles.descripcion} numberOfLines={2}>
                    {item.descripcion}
                  </Text>
                  <View style={styles.chip}>
                    <Text style={styles.chipText}>{`Turno ${item.turno}`}</Text>
                  </View>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialIcons name="menu-book" size={48} color={Colors.surfaceVariant} />
                <Text style={styles.emptyText}>Este CDT no tiene materias asignadas</Text>
              </View>
            }
          />
        )}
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
  listContent: { padding: 16, gap: 12 },
  listHeader: { gap: 12, marginBottom: 4 },
  cdtHeader: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.surfaceVariant,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24, alignItems: 'center',
    justifyContent: 'center', marginRight: 12, backgroundColor: Colors.primary,
  },
  cdtInfo: { flex: 1 },
  cdtNombre: { fontSize: 16, fontWeight: '700', color: Colors.neutral },
  cdtTurno: { fontSize: 12, color: Colors.secondary, marginTop: 2 },
  contador: { fontSize: 13, color: Colors.secondary },
  card: {
    flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 12,
    padding: 12, borderWidth: 1, borderColor: Colors.surfaceVariant,
  },
  iconBox: {
    width: 44, height: 44, borderRadius: 8, alignItems: 'center',
    justifyContent: 'center', marginRight: 12, backgroundColor: `${Colors.primary}15`,
  },
  cardInfo: { flex: 1 },
  nombre: { fontSize: 16, fontWeight: '700', color: Colors.neutral, marginBottom: 4 },
  descripcion: { fontSize: 13, color: Colors.secondary, marginBottom: 8 },
  chip: {
    backgroundColor: `${Colors.primary}15`, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 4, alignSelf: 'flex-start',
  },
  chipText: { fontSize: 11, fontWeight: '600', color: Colors.primary },
  emptyContainer: { paddingTop: 60, alignItems: 'center' },
  emptyText: { marginTop: 12, fontSize: 14, color: Colors.secondary },
});
