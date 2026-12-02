# v306 stage 2 checkpoint

Main and production remain at 6ce06069116674f5a762e062df9b3d4ed04017b0 (v30602); backend untouched. Synthetic data only.

- 46906696746: 7/10 initial adapted browser checks passed.
- 46907770587: 678 topics, 2034 stages, 14916/14916 generated tasks; legacy quota, fullscreen and archive sale pass. Remaining failures diagnosed.
- 46909015277: 7/7 jobs pass at 58e180ad58a56f420154e9ea8e4b84722435dc14. Profile isolation 3/3, quick trainers 4/4 (including exact first-training achievement), atomic event/draft write and replay, invalid live authority rejection (18 cases), historical offline upgrade, lifecycle 9/9, published read-only desktop/mobile resume 2/2.
- Candidate SHA256 79dcf860381e156f11e9afa56932f1f83e3d8b35653b3d11e904d08ee6647ce5, materialized in CI only. No production authorization.
- Stage 2 remaining: special learning UI suite (review, plans, mix, written/table). Stage 4 blocker remains: explicit damaged-profile restore workflow timed out; safe rejection of corruption is not recovery. Do not mark the original 13 workflows fully green before equivalent coverage and restore gate complete.

- Special learning CI 46909941387 SUCCESS 8/8; seven groups × two viewports (14/14). Artifact 15621476221; ZIP SHA256 084e4860671e6c6db373e760ee922aa159da45a310290d109a3fa5304709cdf3. Exact three-file pin requested, restricted to working branch; stage 2 closure requires successful pin. No change to production or backend.
