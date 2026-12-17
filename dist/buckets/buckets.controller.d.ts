import { BucketsService } from './buckets.service.js';
export declare class BucketsController {
    private readonly bucketsService;
    constructor(bucketsService: BucketsService);
    getBuckets(): Promise<import("@supabase/storage-js").Bucket[]>;
    getFiles(bucket: string, path?: string): Promise<import("@supabase/storage-js").FileObject[]>;
    createFolder(bucket: string, path: string, folderName: string): Promise<{
        message: string;
        bucket: string;
        folderName: string;
        path: string;
    }>;
    uploadFile(bucket: string, file: any, path: string): Promise<{
        message: string;
        bucket: string;
        path: string;
        fileName: string;
    }>;
    getFileUrl(bucket: string, path: string, fileName: string, download?: string): Promise<{
        signedUrl: string;
        expiresIn: number;
        fileName: string;
    }>;
    deleteFile(bucket: string, path: string, fileName: string): Promise<{
        message: string;
        fileName: string;
    }>;
}
