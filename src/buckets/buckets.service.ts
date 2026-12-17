
import {
  Injectable,
  OnModuleInit,
  BadRequestException,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import {
  createClient,
  type SupabaseClient,
} from '@supabase/supabase-js';

const BUCKETS = [
  'bucket-akademik',
  'bucket-dosen',
  'bucket-materi',
  'bucket-administrasi',
  'bucket-arsip',
];

const FOLDERS: Record<string, string[]> = {
  'bucket-akademik': [
    'Data_Mahasiswa',
    'Data_Nilai',
    'Kartu_Rencana_Studi',
    'Transkrip_Nilai',
  ],

  'bucket-dosen': [
    'Data_Dosen',
    'RPS',
    'Materi_Pengajaran',
  ],

  'bucket-materi': [
    'Materi_Kuliah',
    'Modul_Perkuliahan',
    'Slide_Presentasi',
    'Tugas_Kuliah',
  ],

  'bucket-administrasi': [
    'Surat_Masuk',
    'Surat_Keluar',
    'Dokumen_Keuangan',
    'Dokumen_Kegiatan',
  ],

  'bucket-arsip': [
    'Arsip_Akademik',
    'Arsip_Dosen',
    'Arsip_Mahasiswa',
    'Arsip_Administrasi',
  ],
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const SIGNED_URL_EXPIRY = 60;

const ALLOWED_USER_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
];

@Injectable()
export class BucketsService implements OnModuleInit {
  private supabase: SupabaseClient;

  constructor(private config: ConfigService) {
    const url = this.config.get<string>('SUPABASE_URL');

    const key = this.config.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    if (!url || !key) {
      throw new Error(
        'Konfigurasi Supabase belum lengkap',
      );
    }

    this.supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  async onModuleInit() {
    await this.initializeBuckets();
  }

  // VALIDASI BUCKET
  private validateBucket(bucket: string) {
    if (!BUCKETS.includes(bucket)) {
      throw new BadRequestException(
        'Nama bucket tidak valid',
      );
    }
  }

  // VALIDASI LOKASI
  private validatePath(path: string) {
    const parts = (path || '')
      .split('/')
      .filter(Boolean);

    if (
      parts.some(
        (part) =>
          part === '.' ||
          part === '..' ||
          part.includes('\\') ||
          part.includes('\0'),
      )
    ) {
      throw new BadRequestException(
        'Lokasi folder tidak valid',
      );
    }

    return parts.join('/');
  }

  // VALIDASI NAMA FILE
  private validateFileName(fileName: string) {
    const name = (fileName || '').trim();

    if (
      !name ||
      name === '.' ||
      name === '..' ||
      name === '.keep' ||
      name.includes('/') ||
      name.includes('\\') ||
      name.includes('\0')
    ) {
      throw new BadRequestException(
        'Nama file tidak valid',
      );
    }

    return name;
  }

  // MEMBUAT LOKASI FILE
  private buildFilePath(
    path: string,
    fileName: string,
  ) {
    const safePath = this.validatePath(path);
    const safeName = this.validateFileName(fileName);

    return safePath
      ? `${safePath}/${safeName}`
      : safeName;
  }

  // INISIALISASI BUCKET DAN FOLDER
  async initializeBuckets() {
    const { data, error } =
      await this.supabase.storage.listBuckets();

    if (error) {
      throw new Error(
        `Gagal membaca bucket: ${error.message}`,
      );
    }

    const existing = new Set(
      data.map((item) => item.name),
    );

    for (const bucket of BUCKETS) {
      if (!existing.has(bucket)) {
        const { error: createError } =
          await this.supabase.storage.createBucket(
            bucket,
            {
              public: false,
              fileSizeLimit: MAX_FILE_SIZE,
              allowedMimeTypes: null,
            },
          );

        if (createError) {
          throw new Error(
            `Gagal membuat ${bucket}: ${createError.message}`,
          );
        }
      } else {
        const { error: updateError } =
          await this.supabase.storage.updateBucket(
            bucket,
            {
              public: false,
              fileSizeLimit: MAX_FILE_SIZE,
              allowedMimeTypes: null,
            },
          );

        if (updateError) {
          throw new Error(
            `Gagal memperbarui ${bucket}: ${updateError.message}`,
          );
        }
      }

      // Membuat folder menggunakan file penanda
      for (const folder of FOLDERS[bucket]) {
        const { error: uploadError } =
          await this.supabase.storage
            .from(bucket)
            .upload(
              `${folder}/.keep`,
              new Uint8Array(),
              {
                contentType: 'text/plain',
                upsert: true,
              },
            );

        if (uploadError) {
          throw new Error(
            `Gagal membuat folder ${folder}: ${uploadError.message}`,
          );
        }
      }
    }

    return {
      message: '5 bucket dan folder berhasil diinisialisasi',
    };
  }

  // MENAMPILKAN SEMUA BUCKET
  async getBuckets() {
    const { data, error } =
      await this.supabase.storage.listBuckets();

    if (error) {
      throw new InternalServerErrorException(
        error.message,
      );
    }

    return (data || []).filter((item) =>
      BUCKETS.includes(item.name),
    );
  }

  // MENAMPILKAN FILE DAN FOLDER
  async getFiles(bucket: string, path = '') {
    this.validateBucket(bucket);

    const safePath = this.validatePath(path);

    const { data, error } =
      await this.supabase.storage
        .from(bucket)
        .list(safePath, {
          limit: 100,
          sortBy: {
            column: 'name',
            order: 'asc',
          },
        });

    if (error) {
      throw new BadRequestException(error.message);
    }

    return (data || []).filter(
      (item) => item.name !== '.keep',
    );
  }

  // MEMBUAT FOLDER DAN SUBFOLDER
  async createFolder(
    bucket: string,
    path: string,
    folderName: string,
  ) {
    this.validateBucket(bucket);

    const safePath = this.validatePath(path);
    const name = (folderName || '').trim();

    if (
      !name ||
      name === '.' ||
      name === '..' ||
      name === '.keep' ||
      name.includes('/') ||
      name.includes('\\') ||
      name.includes('\0') ||
      name.length > 100
    ) {
      throw new BadRequestException(
        'Nama folder tidak valid',
      );
    }

    const { data: existing, error: listError } =
      await this.supabase.storage
        .from(bucket)
        .list(safePath);

    if (listError) {
      throw new BadRequestException(
        listError.message,
      );
    }

    const alreadyExists = (existing || []).some(
      (item) =>
        item.name.toLowerCase() === name.toLowerCase() &&
        item.id === null &&
        item.metadata === null,
    );

    if (alreadyExists) {
      throw new ConflictException(
        'Folder dengan nama tersebut sudah ada',
      );
    }

    const folderPath = safePath
      ? `${safePath}/${name}`
      : name;

    const { error } =
      await this.supabase.storage
        .from(bucket)
        .upload(
          `${folderPath}/.keep`,
          new Uint8Array(),
          {
            contentType: 'text/plain',
            upsert: false,
          },
        );

    if (error) {
      throw new BadRequestException(
        `Gagal membuat folder: ${error.message}`,
      );
    }

    return {
      message: 'Folder berhasil dibuat',
      bucket,
      folderName: name,
      path: folderPath,
    };
  }

  // UPLOAD DOKUMEN
  async uploadFile(
    bucket: string,
    path: string,
    file: any,
  ) {
    this.validateBucket(bucket);

    if (
      !file ||
      !file.buffer ||
      !file.originalname
    ) {
      throw new BadRequestException(
        'File tidak valid',
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        'Ukuran dokumen maksimal 5 MB',
      );
    }

    if (
      !ALLOWED_USER_TYPES.includes(file.mimetype)
    ) {
      throw new BadRequestException(
        'Format hanya PDF, DOCX, XLSX, JPG, atau JPEG',
      );
    }

    const fileName = this.validateFileName(
      file.originalname.split(/[\\/]/).pop(),
    );

    const filePath = this.buildFilePath(
      path,
      fileName,
    );

    const { data, error } =
      await this.supabase.storage
        .from(bucket)
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

    if (error) {
      if (
        error.message.toLowerCase().includes(
          'already exists',
        )
      ) {
        throw new ConflictException(
          'Dokumen dengan nama tersebut sudah ada',
        );
      }

      throw new BadRequestException(
        `Gagal upload: ${error.message}`,
      );
    }

    return {
      message: 'Dokumen berhasil diupload',
      bucket,
      path: data.path,
      fileName,
    };
  }

  // PREVIEW DAN DOWNLOAD
  async getFileUrl(
    bucket: string,
    path: string,
    fileName: string,
    download = false,
  ) {
    this.validateBucket(bucket);

    const filePath = this.buildFilePath(
      path,
      fileName,
    );

    const { data, error } =
      await this.supabase.storage
        .from(bucket)
        .createSignedUrl(
          filePath,
          SIGNED_URL_EXPIRY,
          download
            ? { download: fileName }
            : undefined,
        );

    if (error || !data?.signedUrl) {
      throw new NotFoundException(
        'Dokumen tidak ditemukan',
      );
    }

    return {
      signedUrl: data.signedUrl,
      expiresIn: SIGNED_URL_EXPIRY,
      fileName,
    };
  }

  // MENGHAPUS DOKUMEN
  async deleteFile(
    bucket: string,
    path: string,
    fileName: string,
  ) {
    this.validateBucket(bucket);

    const filePath = this.buildFilePath(
      path,
      fileName,
    );

    const { error } =
      await this.supabase.storage
        .from(bucket)
        .remove([filePath]);

    if (error) {
      throw new BadRequestException(
        `Gagal menghapus dokumen: ${error.message}`,
      );
    }

    return {
      message: 'Dokumen berhasil dihapus',
      fileName,
    };
  }
}
