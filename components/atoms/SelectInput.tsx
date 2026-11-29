import { Colors } from '@/constants/Colors';
import { MaterialIcons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  useWindowDimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface SelectInputProps {
  label: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  placeholder?: string;
  options: SelectOption[];
  value: number | string | null;
  onChange: (value: number | string) => void;
  searchPlaceholder?: string;
  onSearch?: (query: string) => Promise<SelectOption[]>;
}

export interface SelectOption {
    label: string;
    value: number | string;
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[áäàâã]/g, 'a')
    .replace(/[éëèê]/g, 'e')
    .replace(/[íïìî]/g, 'i')
    .replace(/[óöòôõ]/g, 'o')
    .replace(/[úüùû]/g, 'u')
    .replace(/ñ/g, 'n');
}

export default function SelectInput({
  label,
  iconName,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  value,
  options,
  onChange,
  onSearch,
}: SelectInputProps) {
  const [open, setOpen] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState<SelectOption[]>([]);
  const [seleccion, setSeleccion] = useState<SelectOption | null>(null);
  const { height: windowHeight } = useWindowDimensions();
  const maxListHeight = Math.max(200, Math.round(windowHeight * 0.45));

  const opcionesFiltradas = useMemo(() => {
    if (onSearch) return resultadosBusqueda;

    const termino = normalizar(busqueda.trim());

    if (!termino) return options;

    return options.filter((opcion) => (
      normalizar(opcion.label).includes(termino) ||
      normalizar(opcion.value.toString()).includes(termino)
    ));
  }, [busqueda, onSearch, options, resultadosBusqueda]);

  const abrir = () => {
    setBusqueda('');
    setErrorBusqueda('');
    setResultadosBusqueda([]);
    setOpen(true);
  };

  const cerrar = () => {
    setBusqueda('');
    setErrorBusqueda('');
    setResultadosBusqueda([]);
    setOpen(false);
  };

  const handleBuscar = async () => {
    if (!onSearch) return;

    const query = busqueda.trim();

    setErrorBusqueda('');

    if (!query) {
      setResultadosBusqueda([]);
      return;
    }

    setBuscando(true);

    try {
      setResultadosBusqueda(await onSearch(query));
    } catch (error) {
      setResultadosBusqueda([]);
      setErrorBusqueda(error instanceof Error && error.message
        ? error.message
        : 'No se pudo realizar la búsqueda.');
    } finally {
      setBuscando(false);
    }
  };

  const handleSelect = (option: SelectOption) => {
    setSeleccion(option);
    onChange(option.value);
    cerrar();
  };

  const selectedOption = seleccion?.value === value
    ? seleccion
    : options.find((option) => option.value === value);

  const textoVacio = onSearch && busqueda.trim() === ''
    ? 'Ingresá un valor y presioná Buscar'
    : 'Sin resultados';

  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <Text style={[styles.label, { color: open ? Colors.primary : Colors.secondary }]}>
          {label}
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.inputContainer, { borderColor: open ? Colors.primary : Colors.border }]}
        onPress={abrir}
        activeOpacity={0.8}
      >
        <MaterialIcons
          name={iconName}
          size={22}
          color={open ? Colors.primary : Colors.secondary}
          style={styles.leftIcon}
        />
        <Text style={[styles.valueText, value == null && styles.placeholder]}>
          {selectedOption?.label ?? placeholder}
        </Text>
        <MaterialIcons name="expand-more" size={22} color={Colors.secondary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={cerrar}>
        <Pressable style={styles.overlay} onPress={cerrar}>
          <KeyboardAvoidingView style={styles.keyboardAvoiding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>{label}</Text>
                <View style={styles.searchContainer}>
                  <MaterialIcons name="search" size={20} color={Colors.secondary} />
                  <TextInput
                    autoFocus
                    style={styles.searchInput}
                    placeholder={searchPlaceholder}
                    placeholderTextColor={Colors.outline}
                    value={busqueda}
                    onChangeText={setBusqueda}
                    returnKeyType="search"
                    onSubmitEditing={onSearch ? handleBuscar : undefined}
                  />
                  {busqueda !== '' && !buscando && (
                    <TouchableOpacity onPress={() => setBusqueda('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <MaterialIcons name="close" size={18} color={Colors.secondary} />
                    </TouchableOpacity>
                  )}
                  {onSearch && (
                    <TouchableOpacity
                      style={styles.searchButton}
                      onPress={handleBuscar}
                      disabled={buscando}
                    >
                      {buscando ? (
                        <ActivityIndicator size="small" color={Colors.onPrimary} />
                      ) : (
                        <Text style={styles.searchButtonText}>Buscar</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
                {errorBusqueda.length > 0 && (
                  <Text style={styles.errorText}>{errorBusqueda}</Text>
                )}
                <FlatList
                style={[styles.resultsList, { maxHeight: maxListHeight }]}
                data={opcionesFiltradas}
                keyExtractor={(item) => item.value.toString()}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.option, item.value === value && styles.optionSelected]}
                    onPress={() => handleSelect(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionText, item.value === value && styles.optionTextSelected]}>
                      {item.label}
                    </Text>
                    {item.value === value && (
                      <MaterialIcons name="check" size={18} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>{textoVacio}</Text>
                  </View>
                }
              />
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    marginTop: 8,
  },
  labelContainer: {
    position: 'absolute',
    top: -10,
    left: 12,
    backgroundColor: Colors.background,
    paddingHorizontal: 4,
    zIndex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 52,
  },
  leftIcon: {
    marginRight: 8,
  },
  valueText: {
    flex: 1,
    fontSize: 15,
    color: Colors.neutral,
  },
  placeholder: {
    color: Colors.outline,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  keyboardAvoiding: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 12,
    maxHeight: '85%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral,
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 44,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.neutral,
    paddingVertical: 8,
  },
  searchButton: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginBottom: 8,
  },
  resultsList: {
    flexGrow: 0,
  },
  emptyContainer: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Colors.secondary,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  optionSelected: {
    backgroundColor: `${Colors.primary}08`,
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  optionText: {
    fontSize: 15,
    color: Colors.neutral,
  },
  optionTextSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: Colors.surfaceVariant,
  },
});
