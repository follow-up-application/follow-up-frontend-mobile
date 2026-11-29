import { Input } from '@/components/atoms/Input';
import { OutlinedButton } from '@/components/atoms/OutlinedButton';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import SelectInput, { SelectOption } from '@/components/atoms/SelectInput';
import { FormField } from '@/components/molecules/FormField';
import ValidationCard from '@/components/molecules/ValidationCard';
import { Colors } from '@/constants/Colors';
import { getAlumno, getAlumnos } from '@/services/alumnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import { crearInscripcion, getInscripcionesByAlumno } from '@/services/inscripcionService';
import { getMaterias } from '@/services/materiaService';
import { getMe } from '@/services/userService';
import type { Alumno } from '@/types/alumno';
import type { Materia } from '@/types/materia';
import { getSession, nombreCompleto, Session, UserRole } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CrearInscripcionScreen() {
  const router = useRouter();

  const [rol, setRol] = useState<UserRole | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [alumnoId, setAlumnoId] = useState<string | null>(null);
  const [alumnoNombre, setAlumnoNombre] = useState('');
  const [alumnoOptions, setAlumnoOptions] = useState<SelectOption[]>([]);
  const [materiaId, setMateriaId] = useState<number | null>(null);
  const [materiaIdText, setMateriaIdText] = useState('');
  const [materiaOptions, setMateriaOptions] = useState<SelectOption[]>([]);
  const [materiaManual, setMateriaManual] = useState(false);
  const [inscripcionesAlumno, setInscripcionesAlumno] = useState<{
    alumnoId: string;
    materias: number[];
  }>({ alumnoId: '', materias: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogoMensaje, setCatalogoMensaje] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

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
      setLoading(true);
      setCatalogoMensaje('');

      try {
        if (rol === 'administrador') {
          const [alumnos, materias] = await Promise.all([getAlumnos(), getMaterias()]);

          if (!vigente) return;

          setMateriaManual(false);
          setAlumnoOptions(
            alumnos.map((alumno) => ({
              label: `${alumno.first_name} ${alumno.last_name} (DNI ${alumno.dni})`,
              value: alumno.id,
            }))
          );
          setMateriaOptions(
            materias.map((materia) => ({
              label: materia.nombre,
              value: materia.id,
            }))
          );
          return;
        }

        const me = await getMe();
        let idAlumno = me.id;
        let nombreAlumno = `${me.firstName} ${me.lastName}`.trim();

        try {
          const alumno: Alumno = await getAlumno(me.id);

          if (!vigente) return;

          idAlumno = alumno.id;
          nombreAlumno = `${alumno.first_name} ${alumno.last_name}`.trim();
        } catch {
          nombreAlumno = nombreAlumno || nombreCompleto(session);
        }

        if (!vigente) return;

        setAlumnoId(idAlumno);
        setAlumnoNombre(nombreAlumno);
        setAlumnoOptions([{ label: nombreAlumno, value: idAlumno }]);

        try {
          const materias: Materia[] = await getMaterias();

          if (!vigente) return;

          setMateriaManual(false);
          setMateriaOptions(
            materias.map((materia) => ({
              label: materia.nombre,
              value: materia.id,
            }))
          );
        } catch (error) {
          if (!vigente) return;

          if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
            setMateriaManual(true);
            setCatalogoMensaje('Tu rol no puede listar materias. Ingresá el ID de la materia.');
          } else {
            throw error;
          }
        }
      } catch (error) {
        if (vigente) {
          setCatalogoMensaje(mensajeDeError(error, 'No se pudieron cargar los datos.'));
        }
      } finally {
        if (vigente) {
          setLoading(false);
        }
      }
    })();

    return () => {
      vigente = false;
    };
  }, [rol, session]);

  useEffect(() => {
    if (!alumnoId) return;

    let vigente = true;

    (async () => {
      try {
        const inscripciones = await getInscripcionesByAlumno(alumnoId);

        if (vigente) {
          setInscripcionesAlumno({
            alumnoId,
            materias: inscripciones.map((inscripcion) => inscripcion.materia_id),
          });
        }
      } catch {
        if (vigente) {
          setInscripcionesAlumno({ alumnoId, materias: [] });
        }
      }
    })();

    return () => {
      vigente = false;
    };
  }, [alumnoId]);

  const materiasInscriptas =
    inscripcionesAlumno.alumnoId === alumnoId ? inscripcionesAlumno.materias : [];

  const materiasDisponibles = materiaOptions.filter(
    (materia) => !materiasInscriptas.includes(Number(materia.value))
  );

  const errores: string[] = [];

  if (!alumnoId) {
    errores.push('Seleccioná un alumno');
  }

  if (materiaId === null || !Number.isFinite(materiaId) || materiaId <= 0) {
    errores.push('Seleccioná una materia');
  } else if (materiasInscriptas.includes(materiaId)) {
    errores.push('El alumno ya está inscripto en esa materia');
  }

  const handleMateriaTexto = (texto: string) => {
    setMateriaIdText(texto);
    setMateriaId(texto ? Number(texto) : null);
  };

  const handleGuardar = async () => {
    if (errores.length > 0 || !alumnoId || materiaId === null) {
      return;
    }

    setSaving(true);
    setErrorGeneral('');

    try {
      await crearInscripcion({ alumno_id: alumnoId, materia_id: materiaId });

      Alert.alert('Inscripción creada', 'El alumno quedó inscripto en la materia.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      const mensaje = mensajeDeError(error, 'No se pudo crear la inscripción.');

      setErrorGeneral(mensaje);
      Alert.alert('Error', mensaje);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={24} color={Colors.neutral} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Crear Inscripción</Text>
        <View style={styles.avatarSmall}>
          <MaterialIcons name="app-registration" size={18} color={Colors.onPrimary} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionTitle}>Nueva Inscripción</Text>
          <Text style={styles.sectionSubtitle}>
            {rol === 'administrador'
              ? 'Seleccioná un alumno y una materia para registrar la inscripción.'
              : 'Elegí una materia para inscribirte.'}
          </Text>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="person" size={16} color={Colors.secondary} />
              <Text style={styles.sectionLabel}>ALUMNO</Text>
            </View>

            {rol === 'administrador' ? (
              <SelectInput
                label="Alumno"
                iconName="person"
                placeholder="Seleccionar alumno..."
                value={alumnoId}
                options={alumnoOptions}
                onChange={(value) => setAlumnoId(String(value))}
              />
            ) : (
              <View style={styles.readOnlyField}>
                <MaterialIcons name="person" size={22} color={Colors.secondary} />
                <View style={styles.readOnlyText}>
                  <Text style={styles.readOnlyLabel}>Alumno</Text>
                  <Text style={styles.readOnlyValue}>
                    {alumnoNombre || nombreCompleto(session as Session)}
                  </Text>
                </View>
                <MaterialIcons name="lock" size={18} color={Colors.outline} />
              </View>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="menu-book" size={16} color={Colors.secondary} />
              <Text style={styles.sectionLabel}>MATERIA</Text>
            </View>

            {materiaManual ? (
              <FormField label="ID de materia">
                <Input
                  iconName="menu-book"
                  placeholder="Ej: 12"
                  value={materiaIdText}
                  onChangeText={handleMateriaTexto}
                  keyboardType="numeric"
                />
              </FormField>
            ) : (
              <>
                <SelectInput
                  label="Materia"
                  iconName="menu-book"
                  placeholder="Seleccionar materia..."
                  value={materiaId}
                  options={materiasDisponibles}
                  onChange={(value) => {
                    setMateriaId(Number(value));
                    setMateriaIdText(String(value));
                  }}
                />
                {alumnoId && materiasDisponibles.length === 0 && (
                  <Text style={styles.aviso}>No hay materias disponibles para este alumno.</Text>
                )}
              </>
            )}
          </View>

          {catalogoMensaje.length > 0 && (
            <View style={styles.infoCard}>
              <MaterialIcons name="info-outline" size={20} color={Colors.secondary} />
              <Text style={styles.infoCardText}>{catalogoMensaje}</Text>
            </View>
          )}

          {errorGeneral.length > 0 && (
            <View style={styles.errorCard}>
              <MaterialIcons name="error-outline" size={20} color={Colors.error} />
              <Text style={styles.errorCardText}>{errorGeneral}</Text>
            </View>
          )}

          <View style={styles.actions}>
            <ValidationCard errors={errores} />
            <PrimaryButton
              title="Guardar Inscripción"
              onPress={handleGuardar}
              isLoading={saving}
              style={styles.primaryBtn}
            />
            <OutlinedButton
              title="Cancelar"
              onPress={() => router.back()}
              style={styles.outlinedBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceVariant,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.neutral,
    flex: 1,
    marginLeft: 12,
  },
  avatarSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.neutral,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.secondary,
    lineHeight: 18,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
    letterSpacing: 0.8,
  },
  readOnlyField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceVariant,
    paddingHorizontal: 12,
    minHeight: 52,
  },
  readOnlyText: {
    flex: 1,
  },
  readOnlyLabel: {
    fontSize: 11,
    color: Colors.secondary,
  },
  readOnlyValue: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.neutral,
  },
  aviso: {
    fontSize: 12,
    color: Colors.secondary,
    marginTop: -8,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  infoCardText: {
    flex: 1,
    fontSize: 13,
    color: Colors.secondary,
    fontWeight: '500',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${Colors.error}12`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorCardText: {
    flex: 1,
    fontSize: 13,
    color: Colors.error,
    fontWeight: '500',
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  primaryBtn: {
    borderRadius: 24,
  },
  outlinedBtn: {
    borderRadius: 24,
  },
});
