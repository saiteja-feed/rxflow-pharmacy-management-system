import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { Prescription } from '../prescriptions/prescription.entity';
import { Order } from '../orders/order.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  // Excluded from default SELECTs; auth.service opts in explicitly to verify login.
  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'enum', enum: Role, default: Role.CUSTOMER })
  role: Role;

  @Column({ default: 'Active' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Prescription, (prescription) => prescription.customer)
  prescriptions: Prescription[];

  @OneToMany(() => Order, (order) => order.customer)
  orders: Order[];
}
