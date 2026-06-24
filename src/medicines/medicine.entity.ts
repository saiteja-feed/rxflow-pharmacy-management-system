import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Supplier } from '../suppliers/supplier.entity';

@Entity('medicines')
export class Medicine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  category: string;

  @Column()
  batch: string;

  @Column({ type: 'date' })
  expiryDate: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column('int', { default: 0 })
  stock: number;

  @Column('int', { default: 50 })
  reorderLevel: number;

  @ManyToOne(() => Supplier, (supplier) => supplier.medicines, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'supplierId' })
  supplier: Supplier;

  @Column({ nullable: true })
  supplierId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /**
   * Mirrors the rule-based inventory monitor from the frontend prototype:
   * 0 stock = Critical, at/under the reorder point = Low, otherwise Healthy.
   * Computed on read only — not persisted.
   */
  get status(): 'Healthy' | 'Low' | 'Critical' {
    if (Number(this.stock) === 0) return 'Critical';
    if (Number(this.stock) <= Number(this.reorderLevel)) return 'Low';
    return 'Healthy';
  }
}
