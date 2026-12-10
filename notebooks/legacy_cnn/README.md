# Legacy CNN (archived, not used at runtime)

During the January 2024 hackathon the team trained a small PyTorch CNN
(`PoseAdvisor` in `model.py`) to regress MediaPipe's 13 body landmarks from a
256x256 grayscale photo. The API then looked up the nearest pose in the pose
library.

This code is kept for the record only:

- The trained weights (`models/model3.pth`, roughly 2 GB because of a
  `Linear(262144, 2056)` layer) were never committed to this repository and
  no copy survives. `model.py` will fail with `FileNotFoundError`.
- The training run in `../train.ipynb` covered about one pass over 894 images
  before it was interrupted, and inference ran with dropout still active
  (`model.eval()` was commented out), so predictions would have been noisy.
- The reference photos in `images/` were scraped from Unsplash and were never
  committed either; they are also lost.

The current API (`api/`) does not need any of this: it runs MediaPipe on the
uploaded photo directly and matches the result against the committed pose
library in `api/data/`.

Files:

- `model.py` - the `PoseAdvisor` network and the original `predict` function.
- `dataset_loader.py` - the PyTorch `Dataset` used for training.
- `landmark_utils.py` - the original landmark extraction, drawing and matching
  helpers that the notebooks and the files above import.

To open the notebooks, install `../requirements.txt` in a separate virtual
environment.
