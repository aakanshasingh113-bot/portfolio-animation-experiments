# Full affine fit (independent x/y scale) of a photo onto a render taken from the
# same plate pose. Prints the photo's rect in the render, normalised [x0 y0 x1 y1].
import sys, cv2, numpy as np
def prep(im, w=900):
    s = w / im.shape[1]
    return cv2.resize(im, (w, int(im.shape[0] * s)), interpolation=cv2.INTER_AREA)
sift = cv2.SIFT_create(5000); bf = cv2.BFMatcher()
P = prep(cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)); R = prep(cv2.imread(sys.argv[2], cv2.IMREAD_GRAYSCALE))
k1, d1 = sift.detectAndCompute(cv2.equalizeHist(P), None); k2, d2 = sift.detectAndCompute(cv2.equalizeHist(R), None)
m = [a for a, b in bf.knnMatch(d1, d2, k=2) if a.distance < 0.8 * b.distance]
src = np.float32([k1[a.queryIdx].pt for a in m]); dst = np.float32([k2[a.trainIdx].pt for a in m])
M, inl = cv2.estimateAffine2D(src, dst, ransacReprojThreshold=5, maxIters=50000, confidence=0.999)
h, w = P.shape; H, W = R.shape
x0, y0 = M @ [0, 0, 1]; x1, y1 = M @ [w, h, 1]
print(sys.argv[1].split('/')[-1], 'inl %d/%d' % (inl.sum(), len(m)), 'shear %.3f %.3f' % (M[0,1], M[1,0]), 'rect %.4f %.4f %.4f %.4f' % (x0/W, y0/H, x1/W, y1/H))
