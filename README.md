# GVHD Atlas

**[Open the interactive GVHD Atlas](https://notecat.github.io/GVHD_Atlas/)** · [Study design and Method](https://notecat.github.io/GVHD_Atlas/study.html) · [Data coverage](https://notecat.github.io/GVHD_Atlas/#data)

GVHD Atlas is an interactive resource for exploring acute graft-versus-host disease (aGVHD) across organs in mice. It combines single-cell RNA sequencing and Stereo-seq spatial transcriptomics to show how cell populations, tissue organization, and gene expression differ between transplantation controls and aGVHD.

## Data coverage

| Assay | Coverage in the browser | Observations |
| --- | --- | ---: |
| 10x Genomics scRNA-seq | Bone marrow, thymus, spleen, skin, small intestine, colon, liver, and brain | 220,838 cells |
| Stereo-seq | Control and aGVHD sections from thymus, spleen, skin, small intestine, colon, liver, and brain | 666,919 spatial bins across 14 sections |

Counts describe the processed datasets available in the interactive atlas.

## Study design

The study used a fully MHC-mismatched C57BL/6-to-BALB/c bone marrow transplantation model. Control recipients received T-cell-depleted donor bone marrow. aGVHD recipients received the same graft supplemented with donor splenic T cells. Tissues for the atlas were collected on day 14 after transplantation. Flow cytometry and histopathology complemented the transcriptomic profiling, and sections adjacent to those profiled by Stereo-seq were used for H&E staining.

![Day 14 tissue collection and preparation for single-cell RNA sequencing, Stereo-seq, and H&E staining](assets/study-sequencing.png)

## Methods at a glance

- **Single-cell profiling.** Tissues were dissociated for 10x Genomics Chromium single-cell 3′ RNA sequencing. Seurat and Harmony were used for quality control, normalization, integration, dimensionality reduction, and clustering. Cell identities were assigned using canonical markers.
- **Spatial profiling.** Stereo-seq reads were processed with SAW and aggregated at bin50 resolution. Seurat was used for normalization and clustering. Spatial annotations used canonical markers and cell-type predictions from TACCO with the single-cell data as a reference.
- **Expression in the browser.** Single-cell plots show the stored normalized RNA layer. Spatial plots show log-transformed RNA counts per 10,000 within each bin. Control and aGVHD sections retain their original coordinates and share an expression color scale when viewed together.

## Explore the atlas

- **Single-cell UMAP** shows tissue-specific clusters and cell-type annotations for each group.
- **Spatial Atlas** shows tissue sections and their annotations, including anatomical regions and predicted cell types for brain.
- **Gene Analysis** shows expression maps and summary charts for a selected gene, with CSV export.
- **Study design and Method** describes sample collection, sequencing, and analysis.

## Data availability and study reference

The study lists **CNP0009533** as the sequencing-data accession. The `data/` directory contains processed resources used by the atlas browser.

*A cross-organ single-cell and spatial transcriptomic atlas defines hematolymphoid-organ remodeling and tissue-specific injury in acute graft-versus-host disease.*
