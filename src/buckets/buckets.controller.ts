
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { BucketsService } from './buckets.service.js';

@Controller('buckets')
export class BucketsController {
  constructor(
    private readonly bucketsService: BucketsService,
  ) {}

  // MENAMPILKAN SEMUA BUCKET
  @Get()
  getBuckets() {
    return this.bucketsService.getBuckets();
  }

  // MENAMPILKAN FILE DAN FOLDER
  @Get(':bucket/files')
  getFiles(
    @Param('bucket') bucket: string,
    @Query('path') path?: string,
  ) {
    return this.bucketsService.getFiles(
      bucket,
      path || '',
    );
  }

  // MEMBUAT FOLDER
  @Post(':bucket/folders')
  createFolder(
    @Param('bucket') bucket: string,
    @Body('path') path: string,
    @Body('folderName') folderName: string,
  ) {
    return this.bucketsService.createFolder(
      bucket,
      path || '',
      folderName,
    );
  }

  // UPLOAD DOKUMEN
  @Post(':bucket/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  uploadFile(
    @Param('bucket') bucket: string,
    @UploadedFile() file: any,
    @Body('path') path: string,
  ) {
    if (!file) {
      throw new BadRequestException(
        'Silakan pilih dokumen terlebih dahulu',
      );
    }

    return this.bucketsService.uploadFile(
      bucket,
      path || '',
      file,
    );
  }

  // PREVIEW DOKUMEN
  @Get(':bucket/file-url')
  getFileUrl(
    @Param('bucket') bucket: string,
    @Query('path') path: string,
    @Query('fileName') fileName: string,
    @Query('download') download?: string,
  ) {
    return this.bucketsService.getFileUrl(
      bucket,
      path || '',
      fileName,
      download === 'true',
    );
  }

  // HAPUS DOKUMEN
  @Delete(':bucket/files')
  deleteFile(
    @Param('bucket') bucket: string,
    @Query('path') path: string,
    @Query('fileName') fileName: string,
  ) {
    return this.bucketsService.deleteFile(
      bucket,
      path || '',
      fileName,
    );
  }
}
