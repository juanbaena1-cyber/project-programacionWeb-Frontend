import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { URL_SERVICIOS } from '@core/models/config';
import { map, Observable } from 'rxjs';

/**
 * Prefijo de la API de proyectos.
 * El backend (app.js) monta las rutas en "/api". Si tu backend desplegado
 * responde en "/api/v1", cambia SOLO esta línea y todo el módulo se ajusta.
 */
const API_PREFIX = '/api';

export interface ProjectUser {
  id: number;
  nombre: string;
  email: string;
  rol_id: number;
  administrador_id?: number | null;
}

export interface Project {
  id: number;
  nombre: string;
  descripcion: string | null;
  fecha_creacion: string;
  administrador_id: number;
  administrador?: ProjectUser;
  usuarios?: ProjectUser[];
}

export interface ProjectPayload {
  nombre: string;
  descripcion?: string;
}

/** Saca el mensaje de error que devuelve el backend ({ message }) o usa uno por defecto. */
export function getApiErrorMessage(error: any, fallback: string): string {
  return error?.error?.message || error?.error?.result || fallback;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectsService {

  private readonly baseUrl = `${URL_SERVICIOS}${API_PREFIX}`;

  constructor(private readonly http: HttpClient) { }

  /** Administrador: todos los proyectos. */
  getAllProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.baseUrl}/projects`);
  }

  /** Usuario: solo los proyectos en los que participa. */
  getMyProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.baseUrl}/projects/mine`);
  }

  /** Detalle del proyecto, con administrador y usuarios asignados. */
  getProjectById(projectId: number): Observable<Project> {
    return this.http.get<Project>(`${this.baseUrl}/projects/${projectId}`);
  }

  createProject(payload: ProjectPayload): Observable<Project> {
    return this.http.post<Project>(`${this.baseUrl}/projects/create`, payload);
  }

  updateProject(projectId: number, payload: ProjectPayload): Observable<Project> {
    return this.http.put<Project>(`${this.baseUrl}/projects/update/${projectId}`, payload);
  }

  deleteProject(projectId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/projects/delete/${projectId}`);
  }

  /** Asigna uno o varios usuarios. Devuelve solo las asignaciones nuevas. */
  assignUsers(projectId: number, userIds: number[]): Observable<any[]> {
    return this.http.post<any[]>(`${this.baseUrl}/projects/${projectId}/usuarios`, { usuario_ids: userIds });
  }

  removeUser(projectId: number, userId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/projects/${projectId}/usuarios/${userId}`);
  }

  /** Usuarios con rol "Usuario" (rol 2) que se pueden asignar a un proyecto. */
  getAssignableUsers(): Observable<ProjectUser[]> {
    return this.http.get<any>(`${this.baseUrl}/users/rol/2`).pipe(
      map((res) => (Array.isArray(res) ? res : (res?.users ?? [])) as ProjectUser[])
    );
  }
}