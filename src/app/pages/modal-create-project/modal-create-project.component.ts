import { Component, Inject, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogModule, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import Swal from 'sweetalert2';
import { MatSnackBar } from '@angular/material/snack-bar';
import { getApiErrorMessage, Project, ProjectsService } from 'app/services/projects/projects.service';

/**
 * Sirve para crear y para editar un proyecto:
 *  - sin data           -> modo creación
 *  - data = { project } -> modo edición
 * El administrador responsable lo toma el backend del token, por eso no se pide aquí.
 */
@Component({
    selector: 'app-modal-create-project',
    imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatDialogActions, MatDialogClose, MatDialogTitle, MatDialogContent, ReactiveFormsModule],
    templateUrl: './modal-create-project.component.html',
    styleUrl: './modal-create-project.component.scss'
})
export class ModalCreateProjectComponent implements OnInit {

  formCreateProject!: FormGroup;
  isEditMode: boolean = false;
  isSaving: boolean = false;

  readonly maxNameLength = 255;
  readonly maxDescriptionLength = 255;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { project?: Project } | null,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly dialogRef: MatDialogRef<ModalCreateProjectComponent>,
    private readonly _snackBar: MatSnackBar,
  ) {
    this.createFormProjects();
  }

  ngOnInit(): void {
    if (this.data?.project) {
      this.isEditMode = true;
      this.formCreateProject.patchValue({
        nombre: this.data.project.nombre,
        descripcion: this.data.project.descripcion ?? ''
      });
    }
  }

  createFormProjects() {
    this.formCreateProject = this._formBuilder.group({
      nombre: ['', [Validators.required, Validators.maxLength(this.maxNameLength), Validators.pattern(/\S/)]],
      descripcion: ['', [Validators.maxLength(this.maxDescriptionLength)]]
    });
  }

  onSubmit() {
    if (this.formCreateProject.invalid) {
      Swal.fire('Error', 'Por favor completa todos los campos', 'error');
      return;
    }

    if (this.isSaving) {
      return;
    }

    const projectDataInformation = {
      nombre: String(this.formCreateProject.get('nombre')?.value).trim(),
      descripcion: String(this.formCreateProject.get('descripcion')?.value ?? '').trim()
    };

    this.isSaving = true;

    const request$ = this.isEditMode
      ? this._projectsService.updateProject(this.data!.project!.id, projectDataInformation)
      : this._projectsService.createProject(projectDataInformation);

    request$.subscribe({
      next: () => {
        const message = this.isEditMode ? 'Proyecto actualizado correctamente' : 'Proyecto creado correctamente';
        this._snackBar.open(message, 'Cerrar', { duration: 5000 });
        this.formCreateProject.reset();
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving = false;
        const fallback = this.isEditMode
          ? 'No se pudo actualizar el proyecto. Por favor, intenta nuevamente.'
          : 'Ocurrió un error inesperado. Por favor, intenta nuevamente.';
        this._snackBar.open(getApiErrorMessage(error, fallback), 'Cerrar', { duration: 5000 });
      }
    });
  }
}
