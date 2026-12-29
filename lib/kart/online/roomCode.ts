import qrcode from "qrcode-generator";

export function roomCode(link: string) {
  const code = qrcode(0, "M");
  code.addData(link);
  code.make();
  return code;
}
