import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api';

interface UploadResponse {
  message: string;
  document: string;
  totalChunks: number;
}

interface AskResponse {
  document: string;
  question: string;
  answer: string;
}

@Component({
  selector: 'app-docbrain',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './docbrain.html',
  styleUrl: './docbrain.css',
})
export class DocBrainComponent {
  private api = inject(ApiService);

  selectedFile: File | null = null;
  documentName = '';
  totalChunks = 0;

  question = '';
  messages: { question: string; answer: string }[] = [];

  isUploading = false;
  isAsking = false;

  errorMessage = '';
  successMessage = '';

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.errorMessage = '';
    this.successMessage = '';

    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.errorMessage = 'Only PDF files are allowed.';
      input.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.errorMessage = 'Maximum PDF size is 10 MB.';
      input.value = '';
      return;
    }

    this.selectedFile = file;
  }

  uploadDocument(): void {
    if (!this.selectedFile || this.isUploading) return;

    this.isUploading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.api.post<UploadResponse>('DocBrain/upload', formData).subscribe({
      next: (response) => {
        this.documentName = response.document;
        this.totalChunks = response.totalChunks;
        this.messages = [];
        this.question = '';
        this.successMessage = response.message || 'Document uploaded successfully.';

        this.selectedFile = null;
        this.isUploading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to upload document.';
        this.isUploading = false;
      },
    });
  }

  askQuestion(): void {
    const query = this.question.trim();

    if (!query || this.isAsking) return;

    this.isAsking = true;
    this.errorMessage = '';

    this.api.post<AskResponse>('DocBrain/ask', { query }).subscribe({
      next: (response) => {
        this.messages.push({
          question: response.question,
          answer: response.answer,
        });

        this.question = '';
        this.isAsking = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to get an AI response.';
        this.isAsking = false;
      },
    });
  }
}
