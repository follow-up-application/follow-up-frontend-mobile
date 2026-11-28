import { Colors } from '@/constants/Colors';
import {
  getCursosDivisionTurno,
  getCursosDivisionTurnoInhabilitados,
  habilitarCursoDivisionTurno,
  inhabilitarCursoDivisionTurno,
} from '@/services/cursoDivisionTurnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import { getSession } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type EstadoCdt = 'activos' | 'inhabilitados';

const PALETA = ['#6750A4', '#B3261E', '#386A20', '#625B71', '#E65100'];

function colorPorIndice(index: number): string {
  return PALETA[index % PALETA.length];
}

function etiquetaCurso(item: CursoDivisionTurno): string {
  return `${item.curso}° ${item.division}`;
}

function textoBusqueda(item: CursoDivisionTurno): string {
  return `${item.curso} ${etiquetaCurso(item)} ${item.division} ${item.turno} ${item.capacidad_maxima}`.toLowerCase();
}

export default function ListadoCdtScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [estado, setEstado] = useState<EstadoCdt>('activos');
  const [busqueda, setBusqueda] = useState('');
  const [activos, setActivos] = useState<CursoDivisionTurno[]>([]);
  const [inhabilitados, setInhabilitados] = useState<CursoDivisionTurno[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [inhabilitandoId, setInhabilitandoId] = useState<number | null>(null);
  const [habilitandoId, setHabilitandoId] = useState<number | null>(null);

  const cargar = useCallback(async (modo: 'initial' | 'refresh' = 'initial') => {
    if (modo === 'refresh') setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const session = await getSession();

      if (!session || session.rol !== 'administrador') {
        router.replace('/login');
        return;
      }

      const [activosData, inhabilitadosData] = await Promise.all([
        getCursosDivisionTurno(),
        getCursosDivisionTurnoInhabilitados(),
      ]);

      setActivos(activosData);
      setInhabilitados(inhabilitadosData);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }

        if (err.status === 403) {
          setError('No tenés permisos para ver el listado de CDT.');
          return;
        }
      }

      setError(mensajeDeError(err, 'No se pudo cargar el listado de CDT.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const verInhabilitados = estado === 'inhabilitados';
  const cdts = verInhabilitados ? inhabilitados : activos;
  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    if (!texto) {
      return cdts;
    }

    return cdts.filter((item) => textoBusqueda(item).includes(texto));
  }, [busqueda, cdts]);

  const inhabilitar = async (cdt: CursoDivisionTurno) => {
    setInhabilitandoId(cdt.id);

    try {
      await inhabilitarCursoDivisionTurno(cdt.id);
      setActivos((prev) => prev.filter((item) => item.id !== cdt.id));
      setInhabilitados((prev) =>
        prev.some((item) => item.id === cdt.id) ? prev : [...prev, cdt]
      );
      Alert.alert(
        'CDT inhabilitado',
        `${etiquetaCurso(cdt)} ya no estará disponible.`,
        [{ text: 'OK' }]
      );
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          Alert.alert('Error', 'No tenés permisos para inhabilitar CDT.');
          return;
        }
      }

      Alert.alert('Error', mensajeDeError(err, 'No se pudo inhabilitar el CDT.'));
    } finally {
      setInhabilitandoId(null);
    }
  };

  const confirmarInhabilitacion = (cdt: CursoDivisionTurno) => {
    Alert.alert(
      'Inhabilitar CDT',
      `¿Estás seguro de que deseas inhabilitar ${etiquetaCurso(cdt)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Inhabilitar', style: 'destructive', onPress: () => inhabilitar(cdt) },
      ]
    );
  };

  const habilitar = async (cdt: CursoDivisionTurno) => {
    setHabilitandoId(cdt.id);

    try {
      await habilitarCursoDivisionTurno(cdt.id);
      setInhabilitados((prev) => prev.filter((item) => item.id !== cdt.id));
      setActivos((prev) =>
        prev.some((item) => item.id === cdt.id) ? prev : [...prev, cdt]
      );
      setEstado('activos');
      Alert.alert(
        'CDT habilitado',
        `${etiquetaCurso(cdt)} ya está disponible.`,
        [{ text: 'OK' }]
      );
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          Alert.alert('Error', 'No tenés permisos para habilitar CDT.');
          return;
        }
      }

      Alert.alert('Error', mensajeDeError(err, 'No se pudo habilitar el CDT.'));
    } finally {
      setHabilitandoId(null);
    }
  };

  const confirmarHabilitacion = (cdt: CursoDivisionTurno) => {
    Alert.alert(
      'Habilitar CDT',
      `¿Querés volver a habilitar ${etiquetaCurso(cdt)}? Estará disponible nuevamente.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Habilitar', onPress: () => habilitar(cdt) },
      ]
    );
  };

  const renderRightActions = (cdt: CursoDivisionTurno) => (
    <TouchableOpacity
      style={styles.inhabilitarAction}
      disabled={inhabilitandoId === cdt.id}
      onPress={() => confirmarInhabilitacion(cdt)}
    >
      {inhabilitandoId === cdt.id ? (
        <ActivityIndicator size="small" color={Colors.white} />
      ) : (
        <MaterialIcons name="block" size={28} color={Colors.white} />
      )}
      <Text style={styles.inhabilitarActionText}>Inhabilitar</Text>
    </TouchableOpacity>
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
          <Text style={styles.headerTitle}>Listado de CDT</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={Colors.outline} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por curso, división o turno..."
              placeholderTextColor={Colors.outline}
              value={busqueda}
              onChangeText={setBusqueda}
            />
            {busqueda.length > 0 && (
              <TouchableOpacity onPress={() => setBusqueda('')}>
                <MaterialIcons name="close" size={20} color={Colors.outline} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, !verInhabilitados && styles.tabActivo]}
              onPress={() => setEstado('activos')}
            >
              <Text style={[styles.tabText, !verInhabilitados && styles.tabTextActivo]}>
                Activos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, verInhabilitados && styles.tabActivo]}
              onPress={() => setEstado('inhabilitados')}
            >
              <Text style={[styles.tabText, verInhabilitados && styles.tabTextActivo]}>
                Inhabilitados
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.contador}>
            {filtrados.length} {filtrados.length === 1 ? 'curso' : 'cursos'}
          </Text>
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
            data={filtrados}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 80 }]}
            refreshing={refreshing}
            onRefresh={() => cargar('refresh')}
            renderItem={({ item, index }) => {
              const contenido = (
                <>
                  <View style={[styles.avatar, { backgroundColor: colorPorIndice(index) }]}>
                    <MaterialIcons name="domain" size={22} color={Colors.white} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.name}>{etiquetaCurso(item)}</Text>
                    <Text style={styles.details}>Turno {item.turno}</Text>
                    <View style={styles.chip}>
                      <Text style={styles.chipText}>
                        Capacidad: {item.capacidad_maxima} alumnos
                      </Text>
                    </View>
                  </View>
                </>
              );

              if (verInhabilitados) {
                return (
                  <View style={styles.card}>
                    {contenido}
                    <TouchableOpacity
                      style={styles.habilitarButton}
                      activeOpacity={0.8}
                      disabled={habilitandoId === item.id}
                      onPress={() => confirmarHabilitacion(item)}
                    >
                      {habilitandoId === item.id ? (
                        <ActivityIndicator size="small" color={Colors.primary} />
                      ) : (
                        <Text style={styles.habilitarButtonText}>Habilitar</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              }

              return (
                <Swipeable renderRightActions={() => renderRightActions(item)}>
                  <TouchableOpacity
                    style={styles.card}
                    activeOpacity={0.7}
                    onPress={() => router.push({
                      pathname: '/(admin)/cdt/[id]' as any,
                      params: { id: item.id.toString() },
                    })}
                  >
                    {contenido}
                    <MaterialIcons name="chevron-right" size={24} color={Colors.outline} />
                  </TouchableOpacity>
                </Swipeable>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialIcons name="domain" size={48} color={Colors.surfaceVariant} />
                <Text style={styles.emptyText}>
                  {verInhabilitados
                    ? 'No hay CDT inhabilitados'
                    : busqueda
                      ? 'No se encontraron cursos'
                      : 'Todavía no hay CDT cargados'}
                </Text>
              </View>
            }
          />
        )}

        <TouchableOpacity
          style={[styles.fab, { bottom: Math.max(insets.bottom, 16) + 16 }]}
          activeOpacity={0.8}
          onPress={() => router.push('/(admin)/cargar-curso' as any)}
        >
          <MaterialIcons name="add" size={28} color={Colors.white} />
        </TouchableOpacity>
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
  searchContainer: {
    padding: 16, backgroundColor: Colors.surface, borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceVariant,
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surfaceVariant,
    borderRadius: 8, paddingHorizontal: 12, height: 40,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: Colors.neutral },
  tabs: {
    flexDirection: 'row', backgroundColor: Colors.surfaceVariant,
    borderRadius: 8, padding: 3, marginTop: 12, gap: 4,
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  tabActivo: { backgroundColor: Colors.white },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.secondary },
  tabTextActivo: { color: Colors.primary },
  contador: { marginTop: 8, fontSize: 12, color: Colors.secondary },
  listContent: { padding: 16, gap: 12 },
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
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.surfaceVariant,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24, alignItems: 'center',
    justifyContent: 'center', marginRight: 12,
  },
  cardInfo: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.neutral },
  details: { fontSize: 13, color: Colors.secondary },
  chip: {
    backgroundColor: `${Colors.primary}15`, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 4, alignSelf: 'flex-start',
  },
  chipText: { fontSize: 11, fontWeight: '600', color: Colors.primary },
  emptyContainer: { paddingTop: 60, alignItems: 'center' },
  emptyText: { marginTop: 12, fontSize: 14, color: Colors.secondary },
  fab: {
    position: 'absolute', right: 16, width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 4, elevation: 6,
  },
  inhabilitarAction: {
    backgroundColor: Colors.error, justifyContent: 'center', alignItems: 'center',
    width: 80, borderRadius: 12, marginLeft: 12,
  },
  inhabilitarActionText: { color: Colors.white, fontSize: 11, fontWeight: '600', marginTop: 4 },
  habilitarButton: {
    backgroundColor: `${Colors.primary}15`, paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 8, minWidth: 80, alignItems: 'center',
    justifyContent: 'center',
  },
  habilitarButtonText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
});
