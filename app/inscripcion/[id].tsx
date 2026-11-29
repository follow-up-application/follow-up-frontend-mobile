import SelectInput, { SelectOption } from '@/components/atoms/SelectInput';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { Colors } from '@/constants/Colors';
import { getAlumno } from '@/services/alumnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import { cambiarEstadoInscripcion, getInscripcion } from '@/services/inscripcionService';
import { getMateria } from '@/services/materiaService';
import {
  ESTADOS_INSCRIPCION,
  EstadoInscripcion,
  Inscripcion,
} from '@/types/inscripcion';
import { clearSession, getSession } from '@/utils/session';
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

function colorEstado(estado: Inscripcion['estado']): string {
  if (estado === 'aprobado') return '#2E7D32';
  if (estado === 'rechazado') return Colors.error;
  return '#E65100';
}

const ESTADO_OPTIONS: SelectOption[] = ESTADOS_INSCRIPCION.map((estado) => ({
  label: estado.charAt(0).toUpperCase() + estado.slice(1),
  value: estado,
}));

export default function InscripcionDetalleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  const id = idParam ? Number(idParam) : NaN;

  const [inscripcion, setInscripcion] = useState<Inscripcion | null>(null);
  const [nombreAlumno, setNombreAlumno] = useState('');
  const [nombreMateria, setNombreMateria] = useState('');
  const [esAdmin, setEsAdmin] = useState(false);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState<EstadoInscripcion | null>(null);
  const [guardandoEstado, setGuardandoEstado] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [errorEstado, setErrorEstado] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargarInscripcion = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setError('No se indicó una inscripción válida.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const session = await getSession();

      if (!session || (session.rol !== 'administrador' && session.rol !== 'alumno')) {
        router.replace('/login');
        return;
      }

      const admin = session.rol === 'administrador';
      const data = await getInscripcion(id);

      if (admin) {
        const [alumno, materia] = await Promise.all([
          getAlumno(data.alumno_id).catch(() => null),
          getMateria(data.materia_id).catch(() => null),
        ]);

        if (alumno) {
          setNombreAlumno(`${alumno.first_name} ${alumno.last_name}`.trim());
        }
        if (materia) {
          setNombreMateria(materia.nombre);
        }
      }

      setEsAdmin(admin);
      setEstadoSeleccionado(data.estado);
      setMensajeEstado('');
      setErrorEstado('');
      setInscripcion(data);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          await clearSession();
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setError('No tenés permisos para ver esta inscripción.');
          return;
        }
        if (err.status === 404) {
          setError('Inscripción no encontrada.');
          return;
        }
      }

      setError(mensajeDeError(err, 'No se pudo cargar el detalle de la inscripción.'));
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      cargarInscripcion();
    }, [cargarInscripcion])
  );

  const cambiarEstado = useCallback(async () => {
    if (!inscripcion || !estadoSeleccionado || guardandoEstado) return;

    setGuardandoEstado(true);
    setMensajeEstado('');
    setErrorEstado('');

    try {
      const actualizada = await cambiarEstadoInscripcion(inscripcion.id, { estado: estadoSeleccionado });

      setInscripcion(actualizada);
      setEstadoSeleccionado(actualizada.estado);
      setMensajeEstado('Estado actualizado correctamente.');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          await clearSession();
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setErrorEstado('Solo un administrador puede cambiar el estado.');
          return;
        }
        if (err.status === 422) {
          setErrorEstado('El estado seleccionado no es válido.');
          return;
        }
      }

      setErrorEstado(mensajeDeError(err, 'No se pudo cambiar el estado de la inscripción.'));
    } finally {
      setGuardandoEstado(false);
    }
  }, [estadoSeleccionado, guardandoEstado, inscripcion, router]);

  const color = inscripcion ? colorEstado(inscripcion.estado) : Colors.primary;
  const tituloMateria = nombreMateria || inscripcion?.materia_nombre || (inscripcion ? `Materia ${inscripcion.materia_id}` : '');
  const subtituloAlumno = nombreAlumno || (inscripcion ? `Alumno ${inscripcion.alumno_id.slice(0, 8)}` : '');

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detalle de Inscripción</Text>
          <View style={styles.headerSpacer} />
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialIcons name="error-outline" size={40} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={cargarInscripcion}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : inscripcion ? (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.perfil}>
              <View style={[styles.avatar, { backgroundColor: `${color}20` }]}>
                <MaterialIcons name="how-to-reg" size={36} color={color} />
              </View>
              <Text style={styles.nombre}>{tituloMateria}</Text>
              <Text style={styles.subtitulo}>{subtituloAlumno}</Text>
              <View style={[styles.estadoChip, { backgroundColor: `${color}20` }]}>
                <Text style={[styles.estadoText, { color }]}>{inscripcion.estado_label}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Datos de la inscripción</Text>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>ID</Text>
                <Text style={[styles.filaValue, styles.idValue]} selectable>
                  {inscripcion.id.toString()}
                </Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Alumno</Text>
                <Text style={styles.filaValue}>{subtituloAlumno}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Materia</Text>
                <Text style={styles.filaValue}>{tituloMateria}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Fecha de inscripción</Text>
                <Text style={styles.filaValue}>{inscripcion.fecha_inscripcion}</Text>
              </View>
              <View style={styles.fila}>
                <Text style={styles.filaLabel}>Estado</Text>
                <Text style={[styles.filaValue, { color }]}>{inscripcion.estado_label}</Text>
              </View>
            </View>

            {esAdmin && (
              <View style={styles.estadoCard}>
                <Text style={styles.sectionTitle}>Cambiar estado</Text>
                <SelectInput
                  label="Nuevo estado"
                  iconName="fact-check"
                  searchPlaceholder="Buscar estado..."
                  options={ESTADO_OPTIONS}
                  value={estadoSeleccionado}
                  onChange={(value) => setEstadoSeleccionado(value as EstadoInscripcion)}
                />
                {mensajeEstado !== '' && <Text style={styles.mensajeEstado}>{mensajeEstado}</Text>}
                {errorEstado !== '' && <Text style={styles.errorEstado}>{errorEstado}</Text>}
                <PrimaryButton
                  title="Guardar estado"
                  onPress={cambiarEstado}
                  isLoading={guardandoEstado}
                />
              </View>
            )}

            <TouchableOpacity style={styles.volverButton} onPress={() => router.back()} activeOpacity={0.8}>
              <Text style={styles.volverButtonText}>Volver al listado</Text>
            </TouchableOpacity>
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
  headerSpacer: { width: 24 },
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
    justifyContent: 'center', marginBottom: 12,
  },
  nombre: { fontSize: 20, fontWeight: '700', color: Colors.neutral, textAlign: 'center' },
  subtitulo: { fontSize: 13, color: Colors.secondary, marginTop: 4, textAlign: 'center' },
  estadoChip: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  estadoText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  infoCard: {
    backgroundColor: Colors.white, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colors.surfaceVariant, gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.neutral, marginBottom: 4 },
  estadoCard: {
    backgroundColor: Colors.white, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colors.surfaceVariant,
  },
  mensajeEstado: { fontSize: 13, color: '#2E7D32', marginBottom: 8 },
  errorEstado: { fontSize: 13, color: Colors.error, marginBottom: 8 },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    gap: 16, borderTopWidth: 1, borderTopColor: Colors.surfaceVariant, paddingTop: 12,
  },
  filaLabel: { fontSize: 14, color: Colors.secondary },
  filaValue: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.neutral, textAlign: 'right' },
  idValue: { fontSize: 12 },
  volverButton: {
    alignItems: 'center', justifyContent: 'center', paddingVertical: 14,
    borderRadius: 24, borderWidth: 1, borderColor: Colors.primary,
  },
  volverButtonText: { fontSize: 15, fontWeight: '600', color: Colors.primary },
});
