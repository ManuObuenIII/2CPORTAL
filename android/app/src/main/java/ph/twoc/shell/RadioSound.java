package ph.twoc.shell;

import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/** The voices that come in, as sound: pieces of 40 ms (IMA ADPCM, made by RAD in the pages) of up to four people, mixed. No Android in here. */
final class RadioSound {
    static final int RATE = 16000, N = 640, FRAME = 324;
    private static final int[] IX = {-1, -1, -1, -1, 2, 4, 6, 8};
    private static final int[] ST = {7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767};

    private static final int START = 4, LATE = 50, KEEP = 6;      // pieces: heard 0.16 s behind the voice; more than 2 s behind skips to what is said now

    private static final class Talk { String name; boolean over, going; final ArrayDeque<short[]> q = new ArrayDeque<>(); }
    private final Map<Integer, Talk> talks = new LinkedHashMap<>();

    synchronized void talk(int n, String name) { Talk t = new Talk(); t.name = name; talks.put(n, t); }
    synchronized void over(int n) { Talk t = talks.get(n); if (t != null) t.over = true; }
    /** The line is gone: what is here is still heard, nothing more comes. */
    synchronized void allOver() { for (Talk t : talks.values()) t.over = true; }
    synchronized void clear() { talks.clear(); }
    synchronized boolean any() { return !talks.isEmpty(); }
    synchronized String who() { String w = ""; for (Talk t : talks.values()) w = t.name; return w; }

    /** One message of the server: the number of the talk (2 bytes) and one piece. */
    synchronized void piece(byte[] d) {
        if (d.length != FRAME + 2) return;
        Talk t = talks.get((d[0] & 255) | (d[1] & 255) << 8);
        if (t == null || t.over) return;
        t.q.add(read(d, 2));
        if (t.q.size() > LATE) while (t.q.size() > KEEP) t.q.poll();
    }

    /** The next 40 ms of everybody together. false = nobody talks any more. */
    synchronized boolean mix(short[] out) {
        int[] sum = new int[N];
        for (Iterator<Talk> i = talks.values().iterator(); i.hasNext(); ) {
            Talk t = i.next();
            if (!t.going && (t.over || t.q.size() >= START)) t.going = true;
            if (!t.going) continue;
            short[] p = t.q.poll();
            if (p == null) { if (t.over) i.remove(); else t.going = false; continue; }      // a hole in the network: wait for a few pieces again
            for (int j = 0; j < N; j++) sum[j] += p[j];
        }
        for (int j = 0; j < N; j++) out[j] = (short) Math.max(-32768, Math.min(32767, sum[j]));
        return !talks.isEmpty();
    }

    static short[] read(byte[] b, int at) {
        int p = (short) ((b[at] & 255) | b[at + 1] << 8), i = Math.min(88, b[at + 2] & 255);
        short[] f = new short[N];
        for (int j = 0; j < N; j++) {
            int x = b[at + 4 + (j >> 1)] & 255, n = (j & 1) == 1 ? x >> 4 : x & 15, s = ST[i], d = s >> 3;
            if ((n & 4) != 0) d += s;
            if ((n & 2) != 0) d += s >> 1;
            if ((n & 1) != 0) d += s >> 2;
            p = Math.max(-32768, Math.min(32767, (n & 8) != 0 ? p - d : p + d));
            i = Math.max(0, Math.min(88, i + IX[n & 7]));
            f[j] = (short) p;
        }
        return f;
    }
}
