export type ServiceStatus = 'Menunggu' | 'Diproses' | 'Selesai';

export interface PengaturanTampilan {
  judul: string;
  subjudul: string;
  logo_url: string;
  background_url: string;
  qr_guest_url?: string;
}

export interface JenisLayanan {
  ID: string;
  Nama_Layanan: string;
  Status: string;
}

export interface DataLayanan {
  ID_Tiket: string;
  Waktu: string;
  Nama_Lengkap: string;
  Alamat: string;
  No_HP: string;
  Jenis_Layanan: string;
  Tujuan: string;
  Status: ServiceStatus;
}

export interface AdminUser {
  User_ID: string;
  Nama_Lengkap: string;
  Jabatan: string;
}

export interface StoredDemoAdmin extends AdminUser {
  Password: string;
}

export interface DatabaseSnapshot {
  status?: string;
  spreadsheetUrl?: string;
  pengaturan: PengaturanTampilan;
  jenisLayanan: JenisLayanan[];
  dataLayanan: DataLayanan[];
  admins: AdminUser[];
}

export type ConnectionMode = 'demo' | 'spreadsheet';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export interface NewLayananPayload {
  nama: string;
  alamat: string;
  noHp: string;
  jenisLayanan: string;
  tujuan: string;
}

export interface ImportRecordInput {
  Waktu?: string;
  Nama_Lengkap: string;
  Alamat: string;
  No_HP?: string;
  Jenis_Layanan: string;
  Tujuan: string;
  Status?: string;
}
