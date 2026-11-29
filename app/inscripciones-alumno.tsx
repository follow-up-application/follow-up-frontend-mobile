import SelectInput, { SelectOption } from '@/components/atoms/SelectInput';
import { Colors } from '@/constants/Colors';
import {
  getAlumno,
  getAlumnos,
} from '@/services/alumnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import { getInscripcionesByAlumno } from '@/services/inscripcionService';
import { getMaterias } from '@/services/materiaService';
import { getMe } from '@/services/userService';
import type { Alumno } from '@/types/alumno';
import type { EstadoInscripcion, Inscripcion } from '@/types/inscripcion';
import type { Materia } from '@/types/materia';
import { clearSession, getSession, nombreCompleto, Session, UserRole } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

export default function InscripcionesAlumnoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [rol, setRol] = useState<UserRole | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [alumnoId, setAlumnoId] = useState<string | null>(null);
  const [alumnoOptions, setAlumnoOptions] = useState<SelectOption[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [loadingCatalogo, setLoadingCatalogo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const manejarError = useCallback(async (err: unknown, mensaje: string) => {
    if (err instanceof ApiRequestError && err.status === 401) {
      await clearSession();
      router.replace('/login');
      return;
    }

    setError(mensajeDeError(err, mensaje));
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      (async () => {
        const s = await getSession();

        if (!activo) return;

        if (!s || (s.rol !== 'administrador' && s.rol !== 'alumno')) {
          router.replace('/login');
          return;
        }

        setSession(s);
        setRol(s.rol);
      })();

      return () => {
        activo = false;
      };
    }, [router])
  );

  useEffect(() => {
    if (!rol || !session) return;

    let vigente = true;

    (async () => {
      setLoadingCatalogo(true);
      setError('');

      try {
        if (rol === 'administrador') {
          const [alumnos, listaMaterias] = await Promise.all([
            getAlumnos(),
            getMaterias().catch(() => [] as Materia[]),
          ]);

          if (!vigente) return;

          const opciones = alumnos.map((alumno) => ({
            label: `${alumno.first_name} ${alumno.last_name} (DNI ${alumno.dni})`,
            value: alumno.id,
          }));

          setAlumnoOptions(opciones);
          setMaterias(listaMaterias);
          setAlumnoId((actual) => actual ?? opciones[0]?.value?.toString() ?? null);
          return;
        }

        const me = await getMe();
        let idAlumno = me.id;
        let nombre = `${me.firstName} ${me.lastName}`.trim();

        try {
          const alumno: Alumno = await getAlumno(me.id);

          if (!vigente) return;

          idAlumno = alumno.id;
          nombre = `${alumno.first_name} ${alumno.last_name}`.trim();
        } catch {
          nombre = nombre || nombreCompleto(session);
        }

        if (!vigente) return;

        setAlumnoId(idAlumno);
        setAlumnoOptions([{ label: nombre, value: idAlumno }]);
      } catch (err) {
        if (!vigente) return;
        await manejarError(err, 'No se pudieron cargar los datos del alumno.');
      } finally {
        if (vigente) setLoadingCatalogo(false);
      }
    })();

    return () => {
      vigente = false;
    };
  }, [manejarError, rol, session]);

  useEffect(() => {
    if (!rol || !alumnoId) return;

    let vigente = true;

    (async () => {
      setLoading(true);
      setError('');

      try {
        const lista = await getInscripcionesByAlumno(alumnoId);

        if (!vigente) return;

        setInscripciones(lista);
      } catch (err) {
        if (!vigente) return;
        await manejarError(err, 'No se pudieron cargar las inscripciones del alumno.');
      } finally {
        if (vigente) setLoading(false);
      }
    })();

    return () => {
      vigente = false;
    };
  }, [alumnoId, manejarError, rol]);

  const alumnoLabel = useMemo(() => {
    const opcion = alumnoOptions.find((item) => item.value === alumnoId);
    return opcion?.label ?? (alumnoId ? `Alumno ${alumnoId.slice(0, 8)}` : '');
  }, [alumnoId, alumnoOptions]);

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

  const recargar = useCallback(() => {
    setInscripciones([]);
    setFiltro('todos');
    setAlumnoId(null);
    setAlumnoOptions([]);
    setLoadingCatalogo(true);
  }, []);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {rol === 'administrador' ? 'Inscripciones de un Alumno' : 'Mis Inscripciones'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {loadingCatalogo ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {rol === 'administrador' && (
              <View style={styles.selectorContainer}>
                <SelectInput
                  label="Alumno"
                  iconName="person"
                  placeholder="Seleccionar alumno..."
                  searchPlaceholder="Buscar por nombre o DNI..."
                  options={alumnoOptions}
                  value={alumnoId}
                  onChange={(value) => setAlumnoId(value.toString())}
                />
              </View>
            )}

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

            {!loading && !error && alumnoLabel !== '' && (
              <Text style={styles.resumen} numberOfLines={1}>
                {alumnoLabel} · {inscripcionesFiltradas.length} {inscripcionesFiltradas.length === 1 ? 'inscripción' : 'inscripciones'}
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
                <TouchableOpacity style={styles.retryButton} onPress={recargar}>
                  <Text style={styles.retryButtonText}>Reintentar</Text>
                </TouchableOpacity>
              </View>
            ) : alumnoId === null ? (
              <View style={styles.centerContainer}>
                <MaterialIcons name="person-off" size={40} color={Colors.outline} />
                <Text style={styles.errorText}>Seleccioná un alumno para ver sus inscripciones.</Text>
              </View>
            ) : (
              <FlatList
                data={inscripcionesFiltradas}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 88 }]}
                refreshing={loading}
                onRefresh={recargar}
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
                        {alumnoLabel}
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
                        ? 'El alumno no tiene inscripciones'
                        : `No hay inscripciones ${FILTROS.find((opcion) => opcion.value === filtro)?.label.toLowerCase() ?? ''}`}
                    </Text>
                  </View>
                }
              />
            )}
          </>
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
  selectorContainer: {
    backgroundColor: Colors.surface, paddingHorizontal: 16, paddingTop: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceVariant,
  },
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
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4, elevation: 5,
  },
});
