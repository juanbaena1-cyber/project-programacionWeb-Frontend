import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { getApiErrorMessage, Project, ProjectsService } from 'app/services/projects/projects.service';

/**
 * Sirve para crear y para editar un proyecto:
 *  - sin data           -> modo creación
 *  - data = { project } -> modo edición
 */
@Component({
  selector: 'app-modal-create-project',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './modal-create-project.component.html',
  styleUrl: './modal-create-project.component.scss'
})
export class ModalCreateProjectComponent implements OnInit {

  formProject!: FormGroup;
  isEditMode = false;
  isSaving = false;

  readonly maxNameLength = 255;
  readonly maxDescriptionLength = 255;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { project?: Project } | null,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly dialogRef: MatDialogRef<ModalCreateProjectComponent>,
    private readonly _snackBar: MatSnackBar
  ) {
    this.createForm();
  }

  ngOnInit(): void {
    if (this.data?.project) {
      this.isEditMode = true;
      this.formProject.patchValue({
        nombre: this.data.project.nombre,
        descripcion: this.data.project.descripcion ?? ''
      });
    }
  }

  private createForm(): void {
    this.formProject = this._formBuilder.group({
      nombre: ['', [Validators.required, Validators.maxLength(this.maxNameLength), Validators.pattern(/\S/)]],
      descripcion: ['', [Validators.maxLength(this.maxDescriptionLength)]]
    });
  }

  onSubmit(): void {
    if (this.formProject.invalid || this.isSaving) {
      this.formProject.markAllAsTouched();
      return;
    }

    const payload = {
      nombre: String(this.formProject.value.nombre).trim(),
      descripcion: String(this.formProject.value.descripcion ?? '').trim()
    };

    this.isSaving = true;

    const request$ = this.isEditMode
      ? this._projectsService.updateProject(this.data!.project!.id, payload)
      : this._projectsService.createProject(payload);

    request$.subscribe({
      next: () => {
        const message = this.isEditMode ? 'Proyecto actualizado correctamente' : 'Proyecto creado correctamente';
        this._snackBar.open(message, 'Cerrar', { duration: 5000 });
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving = false;
        const fallback = this.isEditMode
          ? 'No se pudo actualizar el proyecto. Intenta nuevamente.'
          : 'No se pudo crear el proyecto. Intenta nuevamente.';
        this._snackBar.open(getApiErrorMessage(error, fallback), 'Cerrar', { duration: 5000 });
      }
    });
  }
}
