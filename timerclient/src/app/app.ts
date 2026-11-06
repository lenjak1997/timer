import { Component } from '@angular/core';
import { Timer } from './timer/timer';

@Component({
  imports: [Timer],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
