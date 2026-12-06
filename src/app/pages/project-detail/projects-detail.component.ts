import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { AuthService } from 'app/core/service/auth.service';
import { ModalAssignUsersProjectsComponent } from 'app/pages/modal-assign-users-projects/modal-assign-users-projects.component';
import { ModalCreateProjectComponent } from 'app/pages/modal-create-project/modal-create-project.component';
import { getApiErrorMessage, Project, ProjectUser, ProjectsService } from 'app/services/projects/projects.service';
import { ROLES } from 'app/shared/models/enums';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-projects-detail',
  imports: [
    DatePipe,
    BreadcrumbComponent,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './projects-detail.component.html',
  styleUrl: './projects-detail.component.scss'
})
export class ProjectsDetailComponent implements OnInit {

  displayedColumns: string[] = ['name', 'email', 'role', 'action'];

  breadscrums = [
    {
      title: 'Detalle del proyecto',
      items: ['Proyectos'],
      active: 'Detalle',
    },
  ];

  project: Project | null = null;
  isLoading = true;
  errorMessage = '';

  private projectId = 0;
  private isAdmin = false;
  private currentUserId = 0;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    private readonly dialogModel: MatDialog,
    private readonly _snackBar: MatSnackBar,
    private readonly _projectsService: ProjectsService,
    private readonly _authService: AuthService
  ) { }

  ngOnInit(): void {
    const session = this._authService.getAuthFromSessionStorage();
    this.currentUserId = Number(session?.id);
    this.isAdmin = session?.rol_id === ROLES.ADMIN;

    // Si cambia el :id de la ruta, se vuelve a cargar el detalle
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.projectId = Number(params.get('id'));
      this.loadProject();
    });
  }

  /** Solo el administrador responsable del proyecto puede modificarlo. */
  get canManage(): boolean {
    return this.isAdmin && !!this.project && Number(this.project.administrador_id) === this.currentUserId;
  }

  get members(): ProjectUser[] {
    return this.project?.usuarios ?? [];
  }

  getRoleName(rol_id: number): string {
    switch (rol_id) {
      case ROLES.ADMIN:
        return 'Administrador';
      case ROLES.USER:
        return 'Usuario';
      default:
        return 'Desconocido';
    }
  }

  loadProject(): void {
    if (!Number.isInteger(this.projectId) || this.projectId <= 0) {
      this.project = null;
      this.errorMessage = 'El proyecto indicado no es válido.';
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this._projectsService.getProjectById(this.projectId).subscribe({
      next: (project) => {
        this.project = project;
        this.isLoading = false;
      },
      error: (error) => {
        this.project = null;
        this.errorMessage = getApiErrorMessage(error, 'No se pudo cargar el proyecto.');
        this.isLoading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/page/projects']);
  }

  openModalEditProject(): void {
    if (!this.project) {
      return;
    }

    const dialogRef = this.dialogModel.open(ModalCreateProjectComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '640px',
      disableClose: true,
      data: { project: this.project }
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadProject();
      }
    });
  }

  openModalAssignUsers(): void {
    if (!this.project) {
      return;
    }

    const dialogRef = this.dialogModel.open(ModalAssignUsersProjectsComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '640px',
      disableClose: true,
      data: { projectId: this.project.id, projectName: this.project.nombre }
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadProject();
      }
    });
  }

  removeUser(user: ProjectUser): void {
    if (!this.project) {
      return;
    }

    const projectId = this.project.id;

    Swal.fire({
      title: '¿Quitar usuario del proyecto?',
      text: `${user.nombre} dejará de participar en "${this.project.nombre}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this._projectsService.removeUser(projectId, user.id).subscribe({
        next: (response) => {
          this._snackBar.open(response?.message || 'Usuario removido del proyecto', 'Cerrar', { duration: 5000 });
          this.loadProject();
        },
        error: (error) => {
          this._snackBar.open(
            getApiErrorMessage(error, 'No se pudo quitar al usuario del proyecto.'),
            'Cerrar',
            { duration: 5000 }
          );
        }
      });
    });
  }
}
