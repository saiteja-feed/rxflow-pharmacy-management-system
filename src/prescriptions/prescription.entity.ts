import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../users/user.entity';

export enum PrescriptionStatus {
  PENDING = 'Pending',
  VERIFIED = 'Verified',
  DISPENSED = 'Dispensed',
}

@Entity('prescriptions')
export class Prescription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.prescriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customerId' })
  customer: User;

  @Column()
  customerId: string;

  @Column({ nullable: true })
  doctorName: string;

  @Column('text')
  items: string;

  @Column({ nullable: true })
  fileUrl: string;

  @Column({ type: 'enum', enum: PrescriptionStatus, default: PrescriptionStatus.PENDING })
  status: PrescriptionStatus;

  @CreateDateColumn()
  createdAt: Date;
}
