# Fit a photo plate to app renders: SIFT + RANSAC similarity.
# python3 fit.py photo render1 render2 ...  -> prints rect of photo in each render (normalised) and inliers
import sys, cv2, numpy as np
photo = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
sift = cv2.SIFT_create(4000)
def prep(im, w=1000):
    s = w / im.shape[1]
    return cv2.resize(im, (w, int(im.shape[0] * s)), interpolation=cv2.INTER_AREA)
P = prep(photo)
kp1, d1 = sift.detectAndCompute(cv2.equalizeHist(P), None)
bf = cv2.BFMatcher()
for f in sys.argv[2:]:
    R = prep(cv2.imread(f, cv2.IMREAD_GRAYSCALE))
    kp2, d2 = sift.detectAndCompute(cv2.equalizeHist(R), None)
    m = [a for a, b in bf.knnMatch(d1, d2, k=2) if a.distance < 0.8 * b.distance]
    if len(m) < 6: print(f, 'few', len(m)); continue
    src = np.float32([kp1[a.queryIdx].pt for a in m]); dst = np.float32([kp2[a.trainIdx].pt for a in m])
    M, inl = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=6, maxIters=20000, confidence=0.999)
    if M is None: print(f, 'fail'); continue
    n = int(inl.sum())
    s = np.hypot(M[0,0], M[1,0]); rot = np.degrees(np.arctan2(M[1,0], M[0,0]))
    h, w = P.shape; H, W = R.shape
    x0, y0 = M @ [0, 0, 1]; x1, y1 = M @ [w, h, 1]
    print(f.split('/')[-1], 'inliers', n, '/', len(m), 'rot %.2f' % rot, 'rect %.4f %.4f %.4f %.4f' % (x0 / W, y0 / H, x1 / W, y1 / H))
