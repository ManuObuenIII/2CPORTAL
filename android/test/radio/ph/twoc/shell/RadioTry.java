package ph.twoc.shell;

import java.io.FileOutputStream;

/** For radio.js: RadioLine and RadioSound on a computer, without Android. args: address, log-in, file for the sound. Ends when it is refused or its input closes. */
public class RadioTry {
    public static void main(String[] a) throws Exception {
        RadioSound s = new RadioSound(); FileOutputStream f = new FileOutputStream(a[2]);
        RadioLine l = new RadioLine(a[0], a[1], new RadioLine.To() {
            public void linked(boolean y) { System.out.println("linked " + y); if (!y) s.allOver(); }
            public void talk(int n, String w) { System.out.println("talk " + w); s.talk(n, w); }
            public void over(int n) { System.out.println("over"); s.over(n); }
            public void piece(byte[] d) { s.piece(d); }
            public void refused(String w) { System.out.println("refused " + w); System.exit(0); }
        });
        Thread t = new Thread(() -> {
            short[] b = new short[RadioSound.N]; byte[] o = new byte[RadioSound.N * 2]; long at = System.nanoTime(); boolean was = false;
            try { while (true) {
                boolean any = s.mix(b);
                if (was && !any) System.out.println("silent");
                if (any) { for (int i = 0; i < b.length; i++) { o[2 * i] = (byte) b[i]; o[2 * i + 1] = (byte) (b[i] >> 8); } f.write(o); }
                was = any; at += 40000000L; Thread.sleep(Math.max(0, (at - System.nanoTime()) / 1000000));
            } } catch (Exception e) { e.printStackTrace(); }
        }); t.setDaemon(true); t.start();
        while (System.in.read() >= 0) { l.network(); }
        l.close(); System.exit(0);
    }
}
