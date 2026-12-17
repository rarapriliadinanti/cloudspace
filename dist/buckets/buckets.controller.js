var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get, Post, Delete, Param, Query, Body, UploadedFile, UseInterceptors, BadRequestException, } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { BucketsService } from './buckets.service.js';
let BucketsController = class BucketsController {
    bucketsService;
    constructor(bucketsService) {
        this.bucketsService = bucketsService;
    }
    getBuckets() {
        return this.bucketsService.getBuckets();
    }
    getFiles(bucket, path) {
        return this.bucketsService.getFiles(bucket, path || '');
    }
    createFolder(bucket, path, folderName) {
        return this.bucketsService.createFolder(bucket, path || '', folderName);
    }
    uploadFile(bucket, file, path) {
        if (!file) {
            throw new BadRequestException('Silakan pilih dokumen terlebih dahulu');
        }
        return this.bucketsService.uploadFile(bucket, path || '', file);
    }
    getFileUrl(bucket, path, fileName, download) {
        return this.bucketsService.getFileUrl(bucket, path || '', fileName, download === 'true');
    }
    deleteFile(bucket, path, fileName) {
        return this.bucketsService.deleteFile(bucket, path || '', fileName);
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "getBuckets", null);
__decorate([
    Get(':bucket/files'),
    __param(0, Param('bucket')),
    __param(1, Query('path')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "getFiles", null);
__decorate([
    Post(':bucket/folders'),
    __param(0, Param('bucket')),
    __param(1, Body('path')),
    __param(2, Body('folderName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "createFolder", null);
__decorate([
    Post(':bucket/upload'),
    UseInterceptors(FileInterceptor('file', {
        limits: {
            fileSize: 5 * 1024 * 1024,
        },
    })),
    __param(0, Param('bucket')),
    __param(1, UploadedFile()),
    __param(2, Body('path')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "uploadFile", null);
__decorate([
    Get(':bucket/file-url'),
    __param(0, Param('bucket')),
    __param(1, Query('path')),
    __param(2, Query('fileName')),
    __param(3, Query('download')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "getFileUrl", null);
__decorate([
    Delete(':bucket/files'),
    __param(0, Param('bucket')),
    __param(1, Query('path')),
    __param(2, Query('fileName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], BucketsController.prototype, "deleteFile", null);
BucketsController = __decorate([
    Controller('buckets'),
    __metadata("design:paramtypes", [BucketsService])
], BucketsController);
export { BucketsController };
//# sourceMappingURL=buckets.controller.js.map