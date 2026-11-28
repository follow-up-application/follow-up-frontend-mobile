import { Input } from '@/components/atoms/Input';
import { OutlinedButton } from '@/components/atoms/OutlinedButton';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import SelectInput from '@/components/atoms/SelectInput';
import { FormField } from '@/components/molecules/FormField';
import ValidationCard from '@/components/molecules/ValidationCard';
import { Colors } from '@/constants/Colors';
import { getCursoDivisionTurno, updateCursoDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { ApiRequestError, mensajeDeError } from '@/services/httpClient';
import type { UpdateCursoDivisionTurnoRequest } from '@/types/cursoDivisionTurno';
import { getSession } from '@/utils/session';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const GRADOS = [
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6', value: '6' },
  { label: '7', value: '7' },
  { label: '8', value: '8' },
  { label: '9', value: '9' },
];

const DIVISIONES = [
  { label: 'A', value: 'A' },
  { label: 'B', value: 'B' },
  { label: 'C', value: 'C' },
  { label: 'D', value: 'D' },
  { label: 'E', value: 'E' },
];

const TURNOS = [
  { label: 'Mañana', value: 'Mañana' },
  { label: 'Tarde', value: 'Tarde' },
];

export default function EditarCdtScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const idParam = params.id;
  const idTexto = Array.isArray(idParam) ? idParam[0] : idParam;
  const id = Number(idTexto);

  const [curso, setCurso] = useState('');
  const [division, setDivision] = useState('');
  const [turno, setTurno] = useState('');
  const [capacidad, setCapacidad] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [erroresServidor, setErroresServidor] = useState<Record<string, string>>({});

  const cargarCdt = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setErrorGeneral('No se indicó un CDT válido.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorGeneral('');

    try {
      const session = await getSession();

      if (!session || session.rol !== 'administrador') {
        router.replace('/login');
        return;
      }

      const cdt = await getCursoDivisionTurno(id);

      setCurso(String(cdt.curso));
      setDivision(cdt.division);
      setTurno(cdt.turno);
      setCapacidad(String(cdt.capacidad_maxima));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setErrorGeneral('No tenés permisos para editar este CDT.');
          return;
        }
        if (err.status === 404) {
          setErrorGeneral('CDT no encontrado.');
          return;
        }
      }

      setErrorGeneral(mensajeDeError(err, 'No se pudo cargar el CDT a editar.'));
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      cargarCdt();
    }, [cargarCdt])
  );

  const errores: string[] = [];

  if (!curso.trim()) {
    errores.push('Seleccioná el curso');
  }

  if (!division.trim()) {
    errores.push('Seleccioná la división');
  }

  if (!turno.trim()) {
    errores.push('Seleccioná el turno');
  }

  if (!capacidad.trim()) {
    errores.push('La capacidad máxima es obligatoria');
  } else if (!Number.isInteger(Number(capacidad.trim())) || Number(capacidad.trim()) <= 0) {
    errores.push('La capacidad máxima debe ser un número mayor a 0');
  }

  const handleGuardar = async () => {
    if (!Number.isInteger(id) || id <= 0 || errores.length > 0 || saving) {
      return;
    }

    setSaving(true);
    setErrorGeneral('');
    setErroresServidor({});

    const payload: UpdateCursoDivisionTurnoRequest = {
      curso: curso.trim(),
      division: division.trim().toUpperCase(),
      turno: turno.trim(),
      capacidad_maxima: Number(capacidad.trim()),
    };

    try {
      await updateCursoDivisionTurno(id, payload);

      Alert.alert('CDT actualizado', 'Los cambios se guardaron correctamente.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          router.replace('/login');
          return;
        }
        if (err.status === 403) {
          setErrorGeneral('No tenés permisos para editar este CDT.');
          return;
        }
        if (err.errors) {
          const campos: Record<string, string> = {};

          Object.entries(err.errors).forEach(([campo, mensajes]) => {
            campos[campo] = mensajes[0];
          });

          setErroresServidor(campos);
        }
      }

      setErrorGeneral(mensajeDeError(err, 'No se pudo actualizar el CDT.'));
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
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons name="arrow-back" size={24} color={Colors.neutral} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Editar CDT</Text>
        <View style={styles.avatarSmall}>
          <MaterialIcons name="edit" size={18} color={Colors.onPrimary} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionTitle}>Datos del CDT</Text>
          <Text style={styles.sectionSubtitle}>
            Modificá los campos que necesites y guardá los cambios.
          </Text>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="school" size={16} color={Colors.secondary} />
              <Text style={styles.sectionLabel}>INFORMACIÓN ACADÉMICA</Text>
            </View>

            <SelectInput
              label="Grado / Año"
              iconName="school"
              placeholder="Seleccionar grado..."
              value={curso}
              options={GRADOS}
              onChange={(value) => setCurso(String(value))}
            />
            {erroresServidor.curso ? (
              <Text style={styles.fieldError}>{erroresServidor.curso}</Text>
            ) : null}

            <SelectInput
              label="División"
              iconName="class"
              placeholder="Seleccionar división..."
              value={division}
              options={DIVISIONES}
              onChange={(value) => setDivision(String(value))}
            />
            {erroresServidor.division ? (
              <Text style={styles.fieldError}>{erroresServidor.division}</Text>
            ) : null}

            <SelectInput
              label="Turno"
              iconName="schedule"
              placeholder="Seleccionar turno..."
              value={turno}
              options={TURNOS}
              onChange={(value) => setTurno(String(value))}
            />
            {erroresServidor.turno ? (
              <Text style={styles.fieldError}>{erroresServidor.turno}</Text>
            ) : null}

            <FormField
              label="Capacidad máxima de alumnos"
              errorMessage={erroresServidor.capacidad_maxima}
            >
              <Input
                iconName="groups"
                placeholder="Ej: 30"
                value={capacidad}
                onChangeText={setCapacidad}
                keyboardType="numeric"
                maxLength={3}
              />
            </FormField>
          </View>

          {errorGeneral.length > 0 ? (
            <View style={styles.errorCard}>
              <MaterialIcons name="error-outline" size={20} color={Colors.error} />
              <Text style={styles.errorCardText}>{errorGeneral}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <ValidationCard errors={errores} />
            <PrimaryButton
              title="Guardar Cambios"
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
  safeArea: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, backgroundColor: Colors.background,
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceVariant,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.neutral, flex: 1, marginLeft: 12 },
  avatarSmall: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: Colors.neutral, marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: Colors.secondary, marginBottom: 20 },
  section: { marginBottom: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: Colors.secondary, letterSpacing: 0.8 },
  fieldError: { fontSize: 12, color: Colors.error, marginTop: -12, marginBottom: 12, marginLeft: 4 },
  errorCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${Colors.error}12`,
    borderRadius: 12, padding: 12, marginBottom: 16,
  },
  errorCardText: { flex: 1, fontSize: 13, color: Colors.error, fontWeight: '500' },
  actions: { gap: 12, marginTop: 8 },
  primaryBtn: { borderRadius: 24 },
  outlinedBtn: { borderRadius: 24 },
});
