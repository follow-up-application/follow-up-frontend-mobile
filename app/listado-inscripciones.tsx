import { Colors } from '@/constants/Colors';
import { getAlumnos } from '@/services/alumnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import { getInscripciones } from '@/services/inscripcionService';
import { getMaterias } from '@/services/materiaService';
import type { Alumno } from '@/types/alumno';
import type { EstadoInscripcion, Inscripcion } from '@/types/inscripcion';
import type { Materia } from '@/types/materia';
import { clearSession, getSession } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type FiltroEstado = 'todos' | EstadoInscripcion;

const FILTROS: { value: FiltroEstado; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'aprobado', label: 'Aprobados' },
  { value: 'rechazado', label: 'Rechazados' },
];

function colorEstado(estado: EstadoInscripcion): string {
  if (estado === 'aprobado') return '#2E7D32';
  if (estado === 'rechazado') return Colors.error;
  return '#E65100';
}

export default function ListadoInscripcionesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const session = await getSession();

      if (!session || (session.rol !== 'administrador' && session.rol !== 'alumno')) {
        router.replace('/login');
        return;
      }

      const esAdmin = session.rol === 'administrador';

      const [lista, listaAlumnos, listaMaterias] = await Promise.all([
        getInscripciones(),
        esAdmin ? getAlumnos().catch(() => [] as Alumno[]) : Promise.resolve([] as Alumno[]),
        esAdmin ? getMaterias().catch(() => [] as Materia[]) : Promise.resolve([] as Materia[]),
      ]);

      setInscripciones(lista);
      setAlumnos(listaAlumnos);
      setMaterias(listaMaterias);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        await clearSession();
        router.replace('/login');
        return;
      }

      setError(mensajeDeError(error, 'No se pudo cargar el listado de inscripciones.'));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const nombreAlumno = useMemo(() => {
    const mapa = new Map<string, string>();

    for (const alumno of alumnos) {
      mapa.set(alumno.id, `${alumno.first_name} ${alumno.last_name}`.trim());
    }

    return (id: string) => mapa.get(id) ?? `Alumno ${id.slice(0, 8)}`;
  }, [alumnos]);

  const nombreMateria = useMemo(() => {
    const mapa = new Map<number, string>();

    for (const materia of materias) {
      mapa.set(materia.id, materia.nombre);
    }

    return (id: number) => mapa.get(id) ?? `Materia ${id}`;
  }, [materias]);

  const inscripcionesFiltradas = useMemo(() => {
    if (filtro === 'todos') return inscripciones;

    return inscripciones.filter((item) => item.estado === filtro);
  }, [filtro, inscripciones]);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Listado de Inscripciones</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.filtrosContainer}>
          {FILTROS.map((opcion) => (
            <TouchableOpacity
              key={opcion.value}
              style={[styles.filtroChip, filtro === opcion.value && styles.filtroChipActivo]}
              onPress={() => setFiltro(opcion.value)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filtroText, filtro === opcion.value && styles.filtroTextActivo]}>
                {opcion.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {!loading && !error && (
          <Text style={styles.resumen}>
            {inscripcionesFiltradas.length} {inscripcionesFiltradas.length === 1 ? 'inscripción' : 'inscripciones'}
          </Text>
        )}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialIcons name="error-outline" size={40} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={cargar}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={inscripcionesFiltradas}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 88 }]}
            refreshing={loading}
            onRefresh={cargar}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => router.push({
                  pathname: '/inscripcion/[id]' as any,
                  params: { id: item.id.toString() },
                })}
              >
                <View style={[styles.avatar, { backgroundColor: `${colorEstado(item.estado)}20` }]}>
                  <MaterialIcons name="how-to-reg" size={22} color={colorEstado(item.estado)} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.materia_nombre || nombreMateria(item.materia_id)}
                  </Text>
                  <Text style={styles.details} numberOfLines={1}>
                    Alumno: {nombreAlumno(item.alumno_id)}
                  </Text>
                  <Text style={styles.fecha}>Inscripta el {item.fecha_inscripcion}</Text>
                </View>
                <View style={[styles.estadoChip, { backgroundColor: `${colorEstado(item.estado)}20` }]}>
                  <Text style={[styles.estadoText, { color: colorEstado(item.estado) }]}>
                    {item.estado_label}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialIcons name="fact-check" size={48} color={Colors.surfaceVariant} />
                <Text style={styles.emptyText}>
                  {filtro === 'todos'
                    ? 'Todavía no hay inscripciones'
                    : `No hay inscripciones ${FILTROS.find((opcion) => opcion.value === filtro)?.label.toLowerCase() ?? ''}`}
                </Text>
              </View>
            }
          />
        )}

        <TouchableOpacity
          style={[styles.fab, { bottom: Math.max(insets.bottom, 16) + 16 }]}
          activeOpacity={0.8}
          onPress={() => router.push('/crear-inscripcion' as any)}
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
  headerSpacer: { width: 24 },
  filtrosContainer: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16,
    paddingVertical: 12, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceVariant,
  },
  filtroChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18,
    backgroundColor: Colors.surfaceVariant,
  },
  filtroChipActivo: { backgroundColor: Colors.primary },
  filtroText: { fontSize: 12, fontWeight: '600', color: Colors.secondary },
  filtroTextActivo: { color: Colors.white },
  resumen: { fontSize: 12, color: Colors.secondary, paddingHorizontal: 16, paddingTop: 12 },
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
    gap: 12,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: Colors.neutral, marginBottom: 4 },
  details: { fontSize: 12, color: Colors.secondary, marginBottom: 4 },
  fecha: { fontSize: 11, color: Colors.outline },
  estadoChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  estadoText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  emptyContainer: { paddingTop: 60, alignItems: 'center' },
  emptyText: { marginTop: 12, fontSize: 14, color: Colors.secondary, textAlign: 'center' },
  fab: {
    position: 'absolute', right: 16, width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 4, elevation: 6,
  },
});
