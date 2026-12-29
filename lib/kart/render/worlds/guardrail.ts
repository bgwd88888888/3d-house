import type { CircuitId } from "../../circuits";

function fretwork(c: CanvasRenderingContext2D, hue: string, relief: string, jade: boolean) {
  const grad = c.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,jade ? "#ab9864" : "#fff5de");
  grad.addColorStop(0.16,hue);
  grad.addColorStop(0.7,jade ? "#132c30" : "#731728");
  grad.addColorStop(1,jade ? "#524b36" : "#c35822");
  c.fillStyle = grad;
  c.fillRect(0,0,1024,128);
  c.strokeStyle = jade ? "#e5ca86" : "#ffde8d";
  for (let j=0;j<8;j++) {
    const x = j*128;
    c.lineWidth = 6;
    c.strokeRect(x+4,16,120,86);
    c.beginPath();
    c.moveTo(x+6,47); c.lineTo(x+45,47); c.lineTo(x+45,68); c.lineTo(x+27,68); c.lineTo(x+27,34);
    c.moveTo(x+122,72); c.lineTo(x+83,72); c.lineTo(x+83,51); c.lineTo(x+101,51); c.lineTo(x+101,85);
    c.stroke();
    c.fillStyle = relief;
    c.save();
    c.translate(x+64,60);
    c.rotate(Math.PI*0.25);
    c.fillRect(-14,-14,28,28);
    c.restore();
  }
}

function shield(c: CanvasRenderingContext2D, hue: string, relief: string, hazard: boolean) {
  c.fillStyle = hue;
  c.fillRect(0,0,1024,128);
  for (let j=0;j<2;j++) {
    c.save();
    c.translate(j*512,0);
    c.fillStyle = "#11172e";
    c.fillRect(4,13,503,96);
    c.strokeStyle = relief;
    c.lineWidth = 5;
    c.strokeRect(8,20,494,79);
    c.fillStyle = "#75899f";
    c.fillRect(66,26,7,67);
    for (let i=0;i<11;i++) {
      const x = 92+i*36;
      c.beginPath();
      c.moveTo(x,34); c.lineTo(x+25,34); c.lineTo(x+43,84); c.lineTo(x+19,84); c.closePath();
      c.fillStyle = hazard ? (i%2 ? "#443431" : "#ffac22") : i%3 ? hue : relief;
      c.fill();
    }
    c.fillStyle = relief;
    c.fillRect(24,39,24,38); c.fillRect(464,39,24,38);
    c.restore();
  }
}

export function engraved(c: CanvasRenderingContext2D, id: CircuitId, base: string, trim: string) {
  if (id === "celestial" || id === "ruins") fretwork(c,base,trim,id === "ruins");
  else if (id === "orbit" || id === "abyss" || id === "caldera") shield(c,base,trim,id === "caldera");
  else return false;
  c.fillStyle = trim;
  c.fillRect(0,1,1024,6);
  c.fillStyle = "#11162c";
  c.fillRect(0,108,1024,20);
  c.fillStyle = "#c1d7df";
  c.fillRect(0,109,1024,3);
  return true;
}
