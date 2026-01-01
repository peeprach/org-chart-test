import {
  Component,
  AfterViewInit,
  ElementRef,
  ViewChildren,
  QueryList
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

import { ParentSelectDialogComponent } from './parent-select-dialog.component';
import { PositionDialogComponent, PositionDialogResult } from './position-dialog/position-dialog.component';

export interface PositionNode {
  id: number;
  name: string;

  // extra fields
  nameTh?: string;
  nameZh?: string;
  nameVi?: string;
  section?: string;
  salaryType?: 'NORMAL' | 'COMMISSION';

  level: number;
  parentId: number | null;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DragDropModule, MatDialogModule, MatButtonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements AfterViewInit {
  hoveredNodeId: number | null = null;
hoveredParentId: number | null = null;

  positions: PositionNode[] = [];
  levels: number[] = [1];
  levelPositions: Record<number, PositionNode[]> = { 1: [] };

  @ViewChildren('nodeCard', { read: ElementRef })
  nodeElements!: QueryList<ElementRef>;

  nodeCoords: Record<number, { x: number; y: number }> = {};
  hoverId: number | null = null;

  private branchColors = new Map<number, string>();
  private palette = ['#5C6BC0', '#EF5350', '#66BB6A', '#FFA726', '#26C6DA'];

  constructor(private dialog: MatDialog) {}

  ngAfterViewInit(): void {
    this.updateNodeCoords();
    this.nodeElements.changes.subscribe(() => this.updateNodeCoords());
  }

  /* ================= HELPERS ================= */

  getNodesByLevel(level: number): PositionNode[] {
    if (!this.levelPositions[level]) this.levelPositions[level] = [];
    return this.levelPositions[level];
  }

  addLevel(): void {
    const next = this.levels.length + 1;
    this.levels.push(next);
    this.levelPositions[next] = [];
  }

  getLevelDropIds(): string[] {
    return this.levels.map(level => `level-${level}`);
  }

  openPositionDialog(): void {
    const ref = this.dialog.open(PositionDialogComponent, { width: '600px' });

    ref.afterClosed().subscribe((result: PositionDialogResult | null) => {
      if (!result) return;

      this.positions.push({
        id: Date.now(),
        name: result.name,
        nameTh: result.nameTh,
        nameZh: result.nameZh,
        nameVi: result.nameVi,
        section: result.section,
        salaryType: result.salaryType,
        level: 0,
        parentId: null
      });

      setTimeout(() => this.updateNodeCoords()); // defer coordinate update
    });
  }

  /* ================= DRAG & DROP ================= */

  drop(event: CdkDragDrop<any>, level: number): void {
    const item = event.item.data as PositionNode;

    if (level === 1) {
      this.moveNode(item, 1, null);
      return;
    }

    const parents = this.getNodesByLevel(level - 1);
    if (!parents.length) {
      alert(`Cannot drop into Level ${level}. Create Level ${level - 1} first.`);
      return;
    }

    const ref = this.dialog.open(ParentSelectDialogComponent, { data: { parents } });
    ref.afterClosed().subscribe((parentId: number | null) => {
      if (parentId === null) return;
      this.moveNode(item, level, parentId);
    });
  }

  /* ================= MOVE NODE ================= */

  private moveNode(node: PositionNode, level: number, parentId: number | null): void {
    this.removeFromCurrentLevel(node);
    node.level = level;
    node.parentId = parentId;
    this.getNodesByLevel(level).push(node);

    setTimeout(() => this.updateNodeCoords()); // defer coordinate update
  }

  private removeFromCurrentLevel(node: PositionNode): void {
    const arr = this.levelPositions[node.level];
    if (!arr) return;
    const index = arr.findIndex(n => n.id === node.id);
    if (index > -1) arr.splice(index, 1);
  }

  /* ================= DELETE ================= */

  deleteNode(node: PositionNode): void {
    if (!confirm('Are you sure you want to delete this node?')) return;
    this.deleteRecursively(node.id);
    setTimeout(() => this.updateNodeCoords());
  }

  private deleteRecursively(id: number): void {
    const children = this.positions.filter(p => p.parentId === id);
    children.forEach(c => this.deleteRecursively(c.id));

    this.positions = this.positions.filter(p => p.id !== id);

    Object.values(this.levelPositions).forEach(list => {
      const idx = list.findIndex(n => n.id === id);
      if (idx > -1) list.splice(idx, 1);
    });
  }

  /* ================= SVG LINES ================= */

  private updateNodeCoords(): void {
    const container = document.querySelector('.org-wrapper') as HTMLElement;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const newCoords: Record<number, { x: number; y: number }> = {};

    this.nodeElements.forEach(el => {
      const rect = el.nativeElement.getBoundingClientRect();
      const id = Number(el.nativeElement.dataset.id);

      newCoords[id] = {
        x: rect.left - containerRect.left + rect.width / 2,
        y: rect.top - containerRect.top + rect.height / 2
      };
    });

    setTimeout(() => { // defer change detection to next tick
      this.nodeCoords = newCoords;
    });
  }

  getCurvedLines(): { d: string; color: string }[] {
    const paths: { d: string; color: string }[] = [];

    for (const child of this.positions) {
      if (!child.parentId) continue;

      const parent = this.nodeCoords[child.parentId];
      const node = this.nodeCoords[child.id];
      if (!parent || !node) continue;

      const midY = (parent.y + node.y) / 2;

      const d = `
        M ${parent.x} ${parent.y}
        V ${midY}
        C ${parent.x} ${midY},
          ${node.x} ${midY},
          ${node.x} ${node.y}
      `;

      paths.push({ d, color: this.getBranchColor(child.parentId) });
    }

    return paths;
  }

  public getBranchColor(parentId: number): string {
    if (!this.branchColors.has(parentId)) {
      const color = this.palette[this.branchColors.size % this.palette.length];
      this.branchColors.set(parentId, color);
    }
    return this.branchColors.get(parentId)!;
  }

  onNodeHover(node: PositionNode) {
    this.hoveredNodeId = node.id;
    this.hoveredParentId = node.parentId ?? null;
  }
  
  onNodeLeave() {
    this.hoveredNodeId = null;
    this.hoveredParentId = null;
  }
  
}
