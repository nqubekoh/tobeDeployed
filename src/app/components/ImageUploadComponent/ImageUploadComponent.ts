import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {JsonPipe} from '@angular/common';

@Component({
  selector: 'app-image-upload',
  imports: [
    JsonPipe
  ],
  template: `
    <input type="file" (change)="onFileSelected($event)"/>
    <pre>{{ result | json }}</pre>
  `
})
export class ImageUploadComponent {
  result: any;

  constructor(private http: HttpClient) {}

  onFileSelected(event: any) {
    const file = event.target.files[0];
    const formData = new FormData();
    formData.append('image', file);

    this.http.post('http://localhost:3000/analyze', formData).subscribe({
      next: (res) => this.result = res,
      error: (err) => console.error(err)
    });
  }
}
