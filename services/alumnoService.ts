import { apiRequest, apiRequestVoid } from '@/services/httpClient';
import type {
    Alumno,
    CreateAlumnoRequest,
    UpdateAlumnoRequest,
} from '@/types/alumno';

let alumnosPromise: Promise<Alumno[]> | null = null;

export function invalidarAlumnos(): void {
    alumnosPromise = null;
}

/** GET /alumnos — roles administrador y docente. Cacheado durante la sesión. */
export function getAlumnos(force = false): Promise<Alumno[]> {
    if (!alumnosPromise || force) {
        alumnosPromise = apiRequest<Alumno[]>('/alumnos').catch((error) => {
            alumnosPromise = null;
            throw error;
        });
    }

    return alumnosPromise;
}

/** POST /alumnos — roles administrador y docente. */
export async function crearAlumno(request: CreateAlumnoRequest): Promise<Alumno> {
    const alumno = await apiRequest<Alumno>('/alumnos', { method: 'POST', body: request });
    invalidarAlumnos();
    return alumno;
}

/** GET /alumnos/buscar?search= — administrador y docente. */
export function buscarAlumnos(search: string): Promise<Alumno[]> {
    return apiRequest<Alumno[]>('/alumnos/buscar', { query: { search } });
}

/** GET /alumnos/{id} — cualquier rol autenticado. */
export function getAlumno(id: string): Promise<Alumno> {
    return apiRequest<Alumno>(`/alumnos/${id}`);
}

/** PUT /alumnos/{id} — el controller no implementa update, responde 500. */
export async function updateAlumno(id: string, request: UpdateAlumnoRequest): Promise<Alumno> {
    const alumno = await apiRequest<Alumno>(`/alumnos/${id}`, { method: 'PUT', body: request });
    invalidarAlumnos();
    return alumno;
}

/** DELETE /alumnos/{id} — responde 204. */
export async function deleteAlumno(id: string): Promise<void> {
    await apiRequestVoid(`/alumnos/${id}`, { method: 'DELETE' });
    invalidarAlumnos();
}