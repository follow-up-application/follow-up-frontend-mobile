import AdminHeader from '@/components/organisms/AdminHeader';
import DrawerMenu, { DrawerMenuItem } from '@/components/organisms/DrawerMenu';
import EstadoGrid, { StatCardData } from '@/components/organisms/EstadoGrid';
import ModulosList, { ModuloItemData } from '@/components/organisms/ModulosList';
import { Colors } from '@/constants/Colors';
import { clearSession, getSession, nombreCompleto, Session } from '@/utils/session';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { logout } from '@/services/authService';
import { getAdminStatistics } from '@/services/adminService';


export default function AdminDashboard() {
    const router = useRouter();
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [session, setSession] = useState<Session | null>(null);
    const [loadingSession, setLoadingSession] = useState(true);
    const [statsData, setStatsData] = useState<StatCardData[]>([
        { id: '1', label: 'Alumnos', value: '0', icon: 'people', iconColor: '#6750A4' },
        { id: '2', label: 'Tutores', value: '0', icon: 'supervisor-account', iconColor: '#625B71' },
    ]);

    useFocusEffect(
        
        useCallback(() => {
            let activo = true;

            (async () => {
                const s = await getSession();

            if (!activo) return;

            if (!s || s.rol !== 'administrador') {
                router.replace('/login');
                return;
            }

            setSession(s);

            try {
                const data = await getAdminStatistics();

                setStatsData([
                    {
                        id: '1',
                        label: 'Alumnos',
                        value: data.total_alumnos.toString(),
                        icon: 'people',
                        iconColor: '#6750A4',
                    },
                    {
                        id: '2',
                        label: 'Tutores',
                        value: data.total_tutores.toString(),
                        icon: 'supervisor-account',
                        iconColor: '#625B71',
                    },
                ]);
            } catch {
                // el panel muestra los contadores en 0 si la API no responde
            }

            setLoadingSession(false);
            })();

            return () => {
                activo = false;
            };
        }, [router])

        
    );

    const modulosData: ModuloItemData[] = [
        { id: '1', icon: 'person-add', label: 'Cargar Alumno', onPress: () => router.push('/(admin)/cargar-alumno' as any) },
        { id: '5', icon: 'people', label: 'Listado de Alumnos', onPress: () => router.push('/(admin)/listado-alumnos' as any) },
        { id: '2', icon: 'supervisor-account', label: 'Cargar Docente', onPress: () => router.push('/(admin)/cargar-docente' as any) },
        { id: '11', icon: 'supervisor-account', label: 'Cargar Tutor', onPress: () => router.push('/(admin)/cargar-tutor' as any) },
        { id: '12', icon: 'people', label: 'Listado de Tutores', onPress: () => router.push('/(admin)/listado-tutores' as any) },
        { id: '6', icon: 'school', label: 'Listado de Docentes', onPress: () => router.push('/(admin)/listado-docentes' as any) },
        { id: '8', icon: 'menu-book', label: 'Cargar Materia', onPress: () => router.push('/(admin)/cargar-materia' as any) },
        { id: '9', icon: 'library-books', label: 'Listado de Materias', onPress: () => router.push('/(admin)/listado-materias' as any) },
        { id: '14', icon: 'app-registration', label: 'Crear Inscripción', onPress: () => router.push('/crear-inscripcion' as any) },
        { id: '15', icon: 'fact-check', label: 'Listado de Inscripciones', onPress: () => router.push('/listado-inscripciones' as any) },
        { id: '16', icon: 'how-to-reg', label: 'Inscripciones de un Alumno', onPress: () => router.push('/inscripciones-alumno' as any) },
        { id: '17', icon: 'groups', label: 'Inscripciones de una Materia', onPress: () => router.push('/inscripciones-materia' as any) },
        { id: '10', icon: 'manage-accounts', label: 'Listado de Usuarios', onPress: () => router.push('/(admin)/listado-usuarios' as any) },
        { id: '3', icon: 'domain', label: 'Cargar Curso / División', onPress: () => router.push('/(admin)/cargar-curso' as any) },
        { id: '13', icon: 'domain', label: 'Listado de CDT', onPress: () => router.push('/(admin)/listado-cdt' as any) },
        { id: '7', icon: 'fact-check', label: 'Verificar API', onPress: () => router.push('/(admin)/verificar-api' as any) },
    ];

    const drawerItems: DrawerMenuItem[] = [
        { icon: 'dashboard', label: 'Panel Principal' },
        { icon: 'person-add', label: 'Cargar Alumno', onPress: () => router.push('/(admin)/cargar-alumno' as any) },
        { icon: 'people', label: 'Listado de Alumnos', onPress: () => router.push('/(admin)/listado-alumnos' as any) },
        { icon: 'supervisor-account', label: 'Cargar Docente', onPress: () => router.push('/(admin)/cargar-docente' as any) },
        { icon: 'supervisor-account', label: 'Cargar Tutor', onPress: () => router.push('/(admin)/cargar-tutor' as any) },
        { icon: 'people', label: 'Listado de Tutores', onPress: () => router.push('/(admin)/listado-tutores' as any) },
        { icon: 'school', label: 'Listado de Docentes', onPress: () => router.push('/(admin)/listado-docentes' as any) },
        { icon: 'menu-book', label: 'Cargar Materia', onPress: () => router.push('/(admin)/cargar-materia' as any) },
        { icon: 'library-books', label: 'Listado de Materias', onPress: () => router.push('/(admin)/listado-materias' as any) },
        { icon: 'app-registration', label: 'Crear Inscripción', onPress: () => router.push('/crear-inscripcion' as any) },
        { icon: 'fact-check', label: 'Listado de Inscripciones', onPress: () => router.push('/listado-inscripciones' as any) },
        { icon: 'how-to-reg', label: 'Inscripciones de un Alumno', onPress: () => router.push('/inscripciones-alumno' as any) },
        { icon: 'groups', label: 'Inscripciones de una Materia', onPress: () => router.push('/inscripciones-materia' as any) },
        { icon: 'manage-accounts', label: 'Listado de Usuarios', onPress: () => router.push('/(admin)/listado-usuarios' as any) },
        { icon: 'domain', label: 'Cargar Curso / División', onPress: () => router.push('/(admin)/cargar-curso' as any) },
        { icon: 'domain', label: 'Listado de CDT', onPress: () => router.push('/(admin)/listado-cdt' as any) },
        { icon: 'fact-check', label: 'Verificar API', onPress: () => router.push('/(admin)/verificar-api' as any) },
        { icon: 'settings', label: 'Configuración del Sistema' },
    ];

    const handleLogout = async () => {
        // Si el backend no responde, un fallo acá no debe impedir el cierre de
        // sesión local.
        try {
            await logout();
        } catch {
            // se ignora a propósito
        }

        await clearSession();
        router.replace('/login');
    };

    if (loadingSession || !session) {
        return (
            <SafeAreaView style={styles.loadingContainer} edges={['top']}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <AdminHeader
                nombreAdmin={session.first_name}
                onMenuPress={() => setDrawerVisible(true)}
                onNotificationsPress={() => { }}
                onAvatarPress={() => router.push('/(admin)/perfil')}
            />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.titleSection}>
                    <Text style={styles.title}>Panel Administrador</Text>
                    <Text style={styles.subtitle}>Centro de control y gestión escolar.</Text>
                    <View style={styles.divider} />
                </View>

                <EstadoGrid stats={statsData} />

                <ModulosList modulos={modulosData} />

            </ScrollView>

            <DrawerMenu
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                nombre={nombreCompleto(session)}
                rol="Administrador"
                rolColor={Colors.primary}
                items={drawerItems}
                activeLabel="Panel Principal"
                onLogout={handleLogout}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingBottom: 24,
    },
    titleSection: {
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.neutral,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.secondary,
        marginBottom: 12,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.surfaceVariant,
        width: '100%',
    },
});