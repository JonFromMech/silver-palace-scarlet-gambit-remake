export class ScoreSteps {
  constructor() {
    this.Steps = [];
    this.CurrentPhase = null;
  }
  SetCurrentPhase(phase) { this.CurrentPhase = phase; }
  Push(data) {
    if (data.Phase == null) data.Phase = this.CurrentPhase;
    this.Steps.push(data);
  }
  GetAll() { return this.Steps; }
  Count() { return this.Steps.length; }
}
