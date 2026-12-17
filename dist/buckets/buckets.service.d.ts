import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class BucketsService implements OnModuleInit {
    private config;
    private supabase;
    constructor(config: ConfigService);
    onModuleInit(): Promise<void>;
    private validateBucket;
    private validatePath;
    private validateFileName;
    private buildFilePath;
    initializeBuckets(): Promise<{
        message: string;
    }>;
    getBuckets(): Promise<import("@supabase/storage-js").Bucket[]>;
    getFiles(bucket: string, path?: string): Promise<import("@supabase/storage-js").FileObject[]>;
    createFolder(bucket: string, path: string, folderName: string): Promise<{
        message: string;
        bucket: string;
        folderName: string;
        path: string;
    }>;
    uploadFile(bucket: string, path: string, file: any): Promise<{
        message: string;
        bucket: string;
        path: string;
        fileName: string;
    }>;
    getFileUrl(bucket: string, path: string, fileName: string, download?: boolean): Promise<{
        signedUrl: string;
        expiresIn: number;
        fileName: string;
    }>;
    deleteFile(bucket: string, path: string, fileName: string): Promise<{
        message: string;
        fileName: string;
    }>;
}
