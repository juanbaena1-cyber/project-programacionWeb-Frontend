import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { getApiErrorMessage, ProjectUser, ProjectsService } from 'app/services/projects/projects.service';

export interface AssignUsersModalData {
  projectId: number;
  projectName: string;
}

@Component({
  selector: 'app-modal-assign-users-projects',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './modal-assign-users-projects.component.html',
  styleUrl: './modal-assign-users-projects.component.scss'
})
export class ModalAssignUsersProjectsComponent implements OnInit {

  formAssign!: FormGroup;

  isLoading = true;
  isSaving = false;
  loadError = '';

  /** Usuarios que todavía no participan en el proyecto. */
  availableUsers: ProjectUser[] = [];
  /** Usuarios que ya participan en el proyecto. */
  assignedUsers: ProjectUser[] = [];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: AssignUsersModalData,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly dialogRef: MatDialogRef<ModalAssignUsersProjectsComponent>,
    private readonly _snackBar: MatSnackBar
  ) {
    this.formAssign = this._formBuilder.group({
      usuario_ids: [[] as number[], [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      project: this._projectsService.getProjectById(this.data.projectId),
      users: this._projectsService.getAssignableUsers()
    }).subscribe({
      next: ({ project, users }) => {
        this.assignedUsers = project.usuarios ?? [];
        const assignedIds = new Set(this.assignedUsers.map((user) => user.id));
        this.availableUsers = users.filter((user) => !assignedIds.has(user.id));
        this.isLoading = false;
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'No se pudo cargar la información del proyecto.');
        this.isLoading = false;
      }
    });
  }

  get assignedNames(): string {
    return this.assignedUsers.map((user) => user.nombre).join(', ');
  }

  onSubmit(): void {
    if (this.formAssign.invalid || this.isSaving) {
      return;
    }

    const userIds: number[] = this.formAssign.value.usuario_ids;
    this.isSaving = true;

    this._projectsService.assignUsers(this.data.projectId, userIds).subscribe({
      next: (assigned) => {
        const total = Array.isArray(assigned) ? assigned.length : userIds.length;
        const message = total === 1
          ? '1 usuario asignado correctamente'
          : `${total} usuarios asignados correctamente`;
        this._snackBar.open(message, 'Cerrar', { duration: 5000 });
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving = false;
        this._snackBar.open(
          getApiErrorMessage(error, 'No se pudieron asignar los usuarios. Intenta nuevamente.'),
          'Cerrar',
          { duration: 5000 }
        );
      }
    });
  }
}
