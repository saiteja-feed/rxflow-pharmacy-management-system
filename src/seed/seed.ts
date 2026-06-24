import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/user.entity';
import { Medicine } from '../medicines/medicine.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Prescription, PrescriptionStatus } from '../prescriptions/prescription.entity';
import { Order, OrderStatus } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { InventoryAlert } from '../inventory/inventory-alert.entity';
import { Role } from '../common/enums/role.enum';

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER || 'rxflow',
  password: process.env.DB_PASSWORD || 'rxflow',
  database: process.env.DB_NAME || 'rxflow',
  entities: [User, Medicine, Supplier, Prescription, Order, OrderItem, InventoryAlert],
  synchronize: true,
});

async function seed() {
  await dataSource.initialize();

  await dataSource.dropDatabase();
  await dataSource.synchronize();

  const supplierRepo = dataSource.getRepository(Supplier);
  const medicineRepo = dataSource.getRepository(Medicine);
  const userRepo = dataSource.getRepository(User);
  const prescriptionRepo = dataSource.getRepository(Prescription);
  const orderRepo = dataSource.getRepository(Order);
  const alertRepo = dataSource.getRepository(InventoryAlert);

  const suppliers = await supplierRepo.save([
    { name: 'Apex Pharma Distributors', contact: '+91 98450 22310', email: 'orders@apexpharma.in', status: 'Active' },
    { name: 'MedSource Wholesale', contact: '+91 98220 88451', email: 'supply@medsource.com', status: 'Active' },
    { name: 'VitaCore Supplies', contact: '+91 90080 12233', email: 'hello@vitacore.in', status: 'Active' },
    { name: 'NutriHealth Corp', contact: '+91 97010 56789', email: 'contact@nutrihealth.com', status: 'On Hold' },
  ]);

  const medicines = await medicineRepo.save([
    { name: 'Paracetamol 500mg', category: 'Analgesic', batch: 'PCM-2306A', expiryDate: '2027-03-12', price: 25, stock: 420, reorderLevel: 150, supplier: suppliers[0] },
    { name: 'Amoxicillin 250mg', category: 'Antibiotic', batch: 'AMX-2402B', expiryDate: '2026-12-01', price: 68, stock: 60, reorderLevel: 100, supplier: suppliers[1] },
    { name: 'Cetirizine 10mg', category: 'Antihistamine', batch: 'CTZ-2401C', expiryDate: '2027-01-20', price: 18, stock: 310, reorderLevel: 120, supplier: suppliers[0] },
    { name: 'Omeprazole 20mg', category: 'Antacid', batch: 'OMP-2405D', expiryDate: '2027-05-15', price: 42, stock: 35, reorderLevel: 80, supplier: suppliers[2] },
    { name: 'Metformin 500mg', category: 'Antidiabetic', batch: 'MET-2403E', expiryDate: '2027-04-10', price: 32, stock: 0, reorderLevel: 100, supplier: suppliers[1] },
    { name: 'Atorvastatin 10mg', category: 'Cardiac', batch: 'ATV-2310F', expiryDate: '2026-11-05', price: 55, stock: 140, reorderLevel: 90, supplier: suppliers[2] },
    { name: 'Vitamin D3 60K IU', category: 'Vitamin', batch: 'VTD-2407G', expiryDate: '2027-07-02', price: 90, stock: 200, reorderLevel: 70, supplier: suppliers[3] },
    { name: 'Salbutamol Inhaler', category: 'Respiratory', batch: 'SAL-2402H', expiryDate: '2026-08-18', price: 145, stock: 22, reorderLevel: 40, supplier: suppliers[1] },
    { name: 'Betadine Solution', category: 'Antiseptic', batch: 'BDN-2309I', expiryDate: '2026-09-22', price: 75, stock: 95, reorderLevel: 50, supplier: suppliers[0] },
    { name: 'Clobetasol Cream', category: 'Dermatological', batch: 'CLB-2404J', expiryDate: '2027-04-28', price: 60, stock: 48, reorderLevel: 50, supplier: suppliers[2] },
    { name: 'Azithromycin 500mg', category: 'Antibiotic', batch: 'AZI-2406K', expiryDate: '2026-12-19', price: 88, stock: 130, reorderLevel: 90, supplier: suppliers[3] },
    { name: 'Ibuprofen 400mg', category: 'Analgesic', batch: 'IBU-2401L', expiryDate: '2027-01-09', price: 22, stock: 265, reorderLevel: 120, supplier: suppliers[0] },
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);
  const users = await userRepo.save([
    { name: 'S. Reddy', email: 'admin@rxflow.in', passwordHash, role: Role.ADMIN, status: 'Active' },
    { name: 'K. Varma', email: 'pharmacist@rxflow.in', passwordHash, role: Role.PHARMACIST, status: 'Active' },
    { name: 'A. Sharma', email: 'a.sharma@rxflow.in', passwordHash, role: Role.PHARMACIST, status: 'Active' },
    { name: 'P. Nair', email: 'customer@rxflow.in', passwordHash, role: Role.CUSTOMER, status: 'Active' },
    { name: 'R. Iyer', email: 'r.iyer@gmail.com', passwordHash, role: Role.CUSTOMER, status: 'Inactive' },
    { name: 'M. Joshi', email: 'm.joshi@rxflow.in', passwordHash, role: Role.ADMIN, status: 'Active' },
  ]);

  const customer = users.find((u) => u.email === 'customer@rxflow.in')!;
  const customer2 = users.find((u) => u.email === 'r.iyer@gmail.com')!;

  await prescriptionRepo.save([
    { customerId: customer.id, doctorName: 'Dr. Lakshmi Rao', items: 'Amoxicillin 250mg ×10, Cetirizine 10mg ×5', status: PrescriptionStatus.PENDING },
    { customerId: customer2.id, doctorName: 'Dr. Suresh Babu', items: 'Metformin 500mg ×30', status: PrescriptionStatus.VERIFIED },
    { customerId: customer.id, doctorName: 'Dr. Lakshmi Rao', items: 'Atorvastatin 10mg ×30', status: PrescriptionStatus.DISPENSED },
  ]);

  const paracetamol = medicines.find((m) => m.name.startsWith('Paracetamol'))!;
  const cetirizine = medicines.find((m) => m.name.startsWith('Cetirizine'))!;
  const amoxicillin = medicines.find((m) => m.name.startsWith('Amoxicillin'))!;

  await orderRepo.save([
    {
      customerId: customer.id,
      items: [
        { medicineId: paracetamol.id, quantity: 2, unitPrice: paracetamol.price },
        { medicineId: medicines.find((m) => m.name.startsWith('Vitamin D3'))!.id, quantity: 1, unitPrice: 90 },
      ],
      subtotal: 140,
      tax: 7,
      total: 147,
      status: OrderStatus.DELIVERED,
      paymentMode: 'UPI',
    },
    {
      customerId: customer.id,
      items: [{ medicineId: cetirizine.id, quantity: 1, unitPrice: cetirizine.price }],
      subtotal: 18,
      tax: 0.9,
      total: 18.9,
      status: OrderStatus.DELIVERED,
      paymentMode: 'Card',
    },
    {
      customerId: customer.id,
      items: [{ medicineId: amoxicillin.id, quantity: 1, unitPrice: amoxicillin.price }],
      subtotal: 68,
      tax: 3.4,
      total: 71.4,
      status: OrderStatus.PROCESSING,
      paymentMode: 'UPI',
    },
  ]);

  for (const m of medicines) {
    if (Number(m.stock) <= Number(m.reorderLevel)) {
      const status = Number(m.stock) === 0 ? 'Critical' : 'Low';
      const suggestedReorder = Math.max(Number(m.reorderLevel) * 2 - Number(m.stock), Number(m.reorderLevel));
      await alertRepo.save({ medicineId: m.id, status, suggestedReorder });
    }
  }

  console.log('Seed complete. All accounts use password: password123');
  console.log('  Admin:      admin@rxflow.in');
  console.log('  Pharmacist: pharmacist@rxflow.in');
  console.log('  Customer:   customer@rxflow.in');
  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
