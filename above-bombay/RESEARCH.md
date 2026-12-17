# Reference notes

This was a focused desk study. These are design inputs, with no interviews, buyer conversion data or measured site reconstruction.

- [Mumbai municipal tourism guide](https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fb7e5222f047e031e326fe15ff70d11d9&guest_user=english) and [Marine Drive guide](https://www.imptmumbai.in/things-to-do/marine-drive/) informed the curving road, long promenade and banded residential façades. The bend and skyline have been compressed to fit the opening view.
- [MMRDA environmental assessment](https://mmrda.maharashtra.gov.in/sites/default/files/2022-07/1.1.pdf#page=49) provided seasonal context. Monsoon mode lowers visibility and softens the direct light.
- [HB Design residential portfolio](https://www.hbdesign.biz/wp-content/uploads/2025/11/2025_HB-Design_Luxury_V1.pdf#page=45) provided a Mumbai precedent for a private lift lobby and sea-facing rooms. The study uses original dimensions.
- [Architectural Digest India on Ashiesh Shah](https://www.architecturaldigest.in/magazine-story/ashiesh-shah-architecture-design/) informed the pairing of contemporary furniture with handmade objects and local materials.
- [The Boundary virtual tours](https://www.the-boundary.com/virtual-tours) provided a benchmark for exploring an unbuilt property. The main design experiment here connects the exterior approach to a freely navigable interior.
- [Three.js optimisation guide](https://threejs.org/manual/pages/optimize-lots-of-objects.html) and [renderer constants](https://archive.threejs.org/docs/api/en/constants/Renderer.html) informed material batching, repeated geometry and filtered shadows.

## Photographic direction for the second edition

The revision focused on relative scale, overlapping urban layers, recessed windows, warm side light, textile detail and visual quiet. The following sources informed the design direction. No photos were copied into the application.

- [Marine Drive aerial reference](https://www.pexels.com/photo/scenic-aerial-view-of-mumbai-s-marine-drive-34979010/) for the relationship between road, sea and development.
- [Architectural Digest India, a South Mumbai home photographed by Björn Wallander](https://www.architecturaldigest.in/content/vikram-goyal-transforms-apartment-piece-art/) for the balance between artwork, finishes and residential scale.
- [Architectural visualisation studio survey](https://www.boldrvisualization.com/blog/best-archviz-studios-multifamily-hospitality) and [The Boundary](https://www.the-boundary.com/virtual-tours) for photographic presentation and interactive context.

## Motion references

- [Earth Studio easing](https://earth.google.com/studio/docs/en_gb/making-animations/easing/) informed the decision to put acceleration at the departure and arrival of each shot and avoid internal stops.
- [Apple motion guidance](https://developer.apple.com/design/human-interface-guidelines/motion) informed the reduced-motion controls and short feedback transitions.
- [Street View navigation](https://developers.google.com/maps/documentation/javascript/streetview) informed the separation of viewing direction and destination.
- [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls.html) and a [vehicle configurator study](https://adjierizqan.com/projects/porsche-3d/) informed the orbit and zoom inspection model. The application uses its own damped controller.
