import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';

export interface ParentSelectData {
  parents: { id: number; name: string }[];
}

@Component({
  selector: 'app-parent-select-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule],
  templateUrl: './parent-select-dialog.component.html',
  styleUrls: ['./parent-select-dialog.component.css']
})
export class ParentSelectDialogComponent {
    selectedParentId: number | null = null;

  constructor(
    private dialogRef: MatDialogRef<ParentSelectDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ParentSelectData
  ) {}

  select(parentId: number) {
    this.selectedParentId = parentId; // store selection
  }
  

  close() {
    this.dialogRef.close(null);
  }

  confirm() {
    if (this.selectedParentId !== null) {
      this.dialogRef.close(this.selectedParentId);
    } else {
      alert('Please select a parent node first.');
    }
  }
  
}
