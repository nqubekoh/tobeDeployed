import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  ChangeDetectorRef
} from '@angular/core';
import { NgIf } from '@angular/common';
import { FaceDetection, Results } from '@mediapipe/face_detection';
import { Camera } from '@mediapipe/camera_utils';

@Component({
  selector: 'app-selfie-capture',
  standalone: true,
  imports: [NgIf],
  templateUrl: './selfie-capture.component.html',
  styleUrls: ['./selfie-capture.component.css']
})
export class SelfieCaptureComponent implements AfterViewInit, OnDestroy {
  @ViewChild('video') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('overlay') overlayRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('captureCanvas') captureCanvasRef!: ElementRef<HTMLCanvasElement>;

  public capturedImageDataUrl: string | null = null;
  public statusText = 'Initializing...';
  private autoCaptureCooldown = false;
  private camera!: Camera;
  private faceDetection!: FaceDetection;
  private detectingAccessory = false;



  constructor(private cdr: ChangeDetectorRef) {}

  async ngAfterViewInit(): Promise<void> {
    const videoEl = this.videoRef.nativeElement;

    // ✅ Initialize FaceDetection (for bounding box)
    this.faceDetection = new FaceDetection({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`
    });
    this.faceDetection.setOptions({ model: 'short', minDetectionConfidence: 0.7 });
    this.faceDetection.onResults((results: Results) => this.handleFaceResults(results));

    // ✅ Initialize Camera
    this.camera = new Camera(videoEl, {
      onFrame: async () => {
        await this.faceDetection.send({ image: videoEl });
      },
      width: 640,
      height: 480
    });

    await this.camera.start();

    const overlay = this.overlayRef.nativeElement;
    overlay.width = videoEl.videoWidth;
    overlay.height = videoEl.videoHeight;
    this.statusText = 'Align your face inside the oval';
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.camera?.stop();
    const videoEl = this.videoRef?.nativeElement;
    const stream = videoEl?.srcObject as MediaStream;
    if (stream) stream.getTracks().forEach((track) => track.stop());
  }

  private async handleFaceResults(results: Results) {
    const canvas = this.overlayRef.nativeElement;
    const ctx = canvas.getContext('2d')!;
    const video = this.videoRef.nativeElement;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const ovalW = canvas.width * 0.6;
    const ovalH = canvas.height * 0.8;

    // ✅ Lighting check
    const brightness = this.getAverageBrightness(video, canvas.width, canvas.height);
    if (brightness < 50) {
      this.statusText = 'Ensure you’re in a brightly lit room';
      return;
    }
    if (brightness > 220) {
      this.statusText = 'Too bright — reduce glare';
      return;
    }

    // ✅ Sharpness check
    const sharpness = this.getImageSharpness(video, canvas.width, canvas.height);
    if (sharpness < 100) {
      this.statusText = 'Ensure your camera is clear';
      return;
    }

    if (results.detections && results.detections.length > 0) {
      // ✅ Prevent multiple faces
      if (results.detections.length > 1) {
        this.statusText = 'Only one face should be visible';
        return;
      }

      const face = results.detections[0];
      const box = face.boundingBox;
      const faceCx = (box.xCenter ?? 0) * canvas.width;
      const faceCy = (box.yCenter ?? 0) * canvas.height;
      const bw = (box.width ?? 0) * canvas.width;
      const bh = (box.height ?? 0) * canvas.height;

      // ✅ Check for accessories (via FaceMesh)
      // await this.faceMesh.send({ image: video });
      if (this.detectingAccessory) return;

      this.onFaceResults(faceCx, faceCy, bw, bh, cx, cy, ovalW, ovalH);
    } else {
      this.statusText = 'No face detected';
    }
  }

  private onFaceResults(faceCx: number, faceCy: number, bw: number, bh: number, cx: number, cy: number, ovalW: number, ovalH: number) {
    const insideOval = this.pointInEllipse(faceCx, faceCy, cx, cy, ovalW / 2 * 0.8, ovalH / 2 * 0.6);

    const faceArea = bw * bh;
    const ovalArea = Math.PI * (ovalW / 2) * (ovalH / 2);
    const sizeRatio = faceArea / ovalArea;
    const sizeOk = sizeRatio > 0.25 && sizeRatio < 0.8;

    if (!insideOval) {
      this.statusText = 'Move your face to the center';
    } else if (!sizeOk) {
      this.statusText = sizeRatio <= 0.25 ? 'Move closer' : 'Move back a little';
    } else {
      this.statusText = 'Hold still — capturing soon';
    }

    if (insideOval && sizeOk && !this.autoCaptureCooldown) {
      this.autoCaptureCooldown = true;
      setTimeout(() => {
        this.capture();
        setTimeout(() => (this.autoCaptureCooldown = false), 2000);
      }, 700);
    }

    this.drawOverlay(cx, cy, ovalW, ovalH, faceCx, faceCy);
  }

  private drawOverlay(cx: number, cy: number, ovalW: number, ovalH: number, faceCx: number, faceCy: number) {
    const overlay = this.overlayRef.nativeElement;
    const ctx = overlay.getContext('2d')!;
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    // ✅ Blur outside the oval
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, overlay.width, overlay.height);

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.ellipse(cx, cy, ovalW / 2, ovalH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, ovalW / 2, ovalH / 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'lime';
    ctx.beginPath();
    ctx.arc(faceCx, faceCy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private async capture() {
    const video = this.videoRef.nativeElement;
    const cap = this.captureCanvasRef.nativeElement;
    cap.width = video.videoWidth;
    cap.height = video.videoHeight;
    const ctx = cap.getContext('2d')!;
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -cap.width, 0, cap.width, cap.height);
    ctx.restore();

    this.capturedImageDataUrl = cap.toDataURL('image/png');
    this.statusText = 'Captured';
  }

  public manualCapture() {
    this.capture();
  }

  private pointInEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number) {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    return nx * nx + ny * ny <= 1;
  }

  private getAverageBrightness(video: HTMLVideoElement, w: number, h: number): number {
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = w;
    tmpCanvas.height = h;
    const ctx = tmpCanvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      total += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    return total / (data.length / 4);
  }

  private getImageSharpness(video: HTMLVideoElement, w: number, h: number): number {
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = w;
    tmpCanvas.height = h;
    const ctx = tmpCanvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    let sum = 0,
      sumSq = 0;
    for (let i = 0; i < imgData.data.length; i += 4) {
      const gray = (imgData.data[i] + imgData.data[i + 1] + imgData.data[i + 2]) / 3;
      sum += gray;
      sumSq += gray * gray;
    }
    const mean = sum / (imgData.data.length / 4);
    return sumSq / (imgData.data.length / 4) - mean * mean;
  }

  private checkGlareAtLandmarks(points: any[]): boolean {
    const video = this.videoRef.nativeElement;
    const cap = document.createElement('canvas');
    cap.width = video.videoWidth;
    cap.height = video.videoHeight;
    const ctx = cap.getContext('2d')!;
    ctx.drawImage(video, 0, 0, cap.width, cap.height);

    const imgData = ctx.getImageData(0, 0, cap.width, cap.height).data;
    for (const p of points) {
      if (!p) continue;
      const x = Math.floor(p.x * cap.width);
      const y = Math.floor(p.y * cap.height);
      const idx = (y * cap.width + x) * 4;
      const r = imgData[idx],
        g = imgData[idx + 1],
        b = imgData[idx + 2];
      const brightness = (r + g + b) / 3;
      if (brightness > 230) return true;
    }
    return false;
  }

}
