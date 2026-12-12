package app.aura.music;

/** Converts Android's packed real FFT to compact logarithmic display bands. */
final class SpectrumMath {
    private SpectrumMath() {}
    static int[] bands(byte[] fft, int samplingRateMilliHz) {
        int[] levels=new int[72];
        if(fft==null||fft.length<4||samplingRateMilliHz<1000000)return levels;
        double sampleRate=samplingRateMilliHz/1000.0,top=Math.min(16000,sampleRate*.49);
        if(top<=35)return levels;
        int bins=fft.length/2;
        for(int i=0;i<levels.length;i++){
            int low=Math.max(1,Math.min(bins-1,(int)(35*Math.pow(top/35,i/72.0)/sampleRate*fft.length)));
            int high=Math.max(low,Math.min(bins-1,(int)(35*Math.pow(top/35,(i+1)/72.0)/sampleRate*fft.length)));
            double power=0;
            for(int k=low;k<=high;k++){double re=fft[2*k]/128.0,im=fft[2*k+1]/128.0;power+=re*re+im*im;}
            double db=10*Math.log10(Math.max(1e-12,power/(high-low+1)));
            levels[i]=(int)Math.round(255*Math.pow(Math.max(0,Math.min(1,(db+60)/60)),2.2));
        }
        return levels;
    }
}
