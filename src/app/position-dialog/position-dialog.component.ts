import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';

export interface PositionDialogResult {
  name: string;
  nameTh?: string;
  nameZh?: string;
  nameVi?: string;
  section?: string;
  salaryType?: 'NORMAL' | 'COMMISSION';
}

@Component({
  selector: 'app-position-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatInputModule],
  templateUrl: './position-dialog.component.html',
  styleUrls: ['./position-dialog.component.css']
})
export class PositionDialogComponent {

  form: PositionDialogResult = {
    name: '',
    nameTh: '',
    nameZh: '',
    nameVi: '',
    section: '',
    salaryType: 'NORMAL'
  };

  constructor(private dialogRef: MatDialogRef<PositionDialogComponent>) {}

  save(): void {
    if (!this.form.name.trim()) return;

    this.dialogRef.close({
      ...this.form,
      name: this.form.name.trim()
    });
  }

  cancel(): void {
    this.dialogRef.close(null);
  }
}
