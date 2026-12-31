<template>
    <s-card ref="modItemRef" class="mod-item" :class="{ 'cover-drop-hover': coverDropOver }" :clicked=clicked :batch-clicked=batchClicked clickable="true" :id="props.modRef.id + '|' + props.modRef.name" inWindow="none"
        :name="props.modRef.name" :character="props.modRef.character" :data-tag="props.modRef.tag" @click="click" :compact="props.compactMode" :data-layout="props.cardLayout"
        @mouseenter="onCardHoverStart" @mouseleave="onCardHoverEnd"
        @dragenter="onCoverDragEnter" @dragover="onCoverDragOver" @dragleave="onCoverDragLeave" @drop="onCoverDrop"
        @contextmenu.prevent.stop="openEditModDialog">

        <div slot="image" v-if="ifDisplayImage">
            <img id="editDialog-mod-info-image"
                style="width: 100%; height: 100%; max-width: 100%; max-height: 100%; object-fit: cover;" alt="Mod Image"
                :src="img || 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs%3D'" @load="enterWindow" />
        </div>

        <!-- Chữ NEW cho mod mới thêm (31/12/2026): viên vàng chữ đen
             góc trên trái thẻ, trên ảnh bìa; thẻ gọn ảnh làm nền mờ
             thì viên vẫn nằm góc thẻ nên vẫn thấy. Bấm thường vào thẻ
             1 lần là mất (xem click). -->
        <span v-if="isNewMod" class="mod-new-badge">NEW</span>

        <div slot="headline" id="mod-item-headline">
            <span class="mod-item-name">{{ props.modRef.name }}</span>
            <!-- Dấu bản mới Banana: bấm để cập nhật thẳng từ thẻ (1.5.25).
                 Nằm ở hàng tiêu đề nên hiện được cả thẻ thường lẫn thẻ gọn. -->
            <button v-if="gbHasUpdateRef" class="gb-update-btn" :class="{ updating: gbUpdatingRef }"
                @click.stop="updateFromBanana" :title="gbUpdateTitle">
                {{ gbUpdatingRef ? $t('banana.updating') : $t('banana.updateAvailable') }}
            </button>
            <button class="pin-btn" :class="{ pinned: props.modRef.pinned }" @click.stop="togglePin"
                :title="pinTitle" aria-label="Pin to top">
                <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M16,12V4H17V2H7V4H8V12L6,14V16H11.2V22H12.8V16H18V14L16,12Z" />
                </svg>
            </button>
        </div>
        <div slot="text" id="mod-item-text">
            <!-- Dung lượng thư mục mod (Đạt dặn 20/11): chữ nhỏ kiểu dòng
                 đếm mod, ngay dưới tên mod, thẳng lề trái với tên.
                 Nhãn tag nhỏ (Đạt dặn 24/11): tag hiện chung dòng này
                 ("Skin · 2 KB", tag trước, dung lượng sau), 1 màu xám
                 nhạt duy nhất — kế thừa đúng màu dòng dung lượng.
                 sẵn, dòng riêng sẽ che mô tả (xem ghi chú ở displayTag). -->
            <div class="mod-item-size"><span v-if="tagLabel" class="mod-item-tag">{{ tagLabel }}</span>{{ sizeTextSuffix }}</div>
            <s-scroll-view>
                <!-- <p id="mod-hotkeys">Hotkeys: {{ displayHotKeys }}</p> -->
                <p id="mod-item-description">{{ props.modRef.description }}</p>
                <div class="placeholder"></div>
            </s-scroll-view>
        </div>
    </s-card>
</template>

<script setup>
import 'sober'
import { useTemplateRef, computed, defineProps, onMounted, onUnmounted, ref, watch } from 'vue'
import IManager, { g_config_vue } from '../../electron/IManager';
const iManager = new IManager();


import { EventSystem, EventType } from '../../helper/EventSystem';
import { TranslatedText } from '../../helper/Language';
import { ModData } from '../../core/ModHelper';
import { isValidTag } from '../../helper/ModTag';
import { useI18n } from 'vue-i18n';
import { formatModSize } from '../../helper/ModSizeScanner';
import { DialogHelper, DialogID } from '../../helper/DialogHelper';
import { selectedModIdSet, toggleModSelection, toggleModPin, batchSelectedModIdSet, toggleBatchSelection } from '../../helper/SelectedMods';

const { t } = useI18n();

const props = defineProps({
    modRef: {
        type: ModData,
        required: true
    },
    lazyLoad: Boolean,
    compactMode: Boolean,
    cardWidth: {
        type: Number,
        default: 301
    },
    // Kiểu thẻ: 'vertical' (dọc 250×350 như cũ) hay 'horizontal' (ngang 350×280).
    cardLayout: {
        type: String,
        default: 'horizontal'
    },
    // Hiện ảnh gốc đầy đủ thay vì ảnh thu nhỏ 250px (nút bên phải +).
    fullImage: Boolean,
})
const enteredWindow = ref(false);

const ifDisplayImage = ref(true);

const img = ref(null);

// Dung lượng mod: đọc từ thẻ lúc gắn (đã quét thì có ngay từ bộ nhớ
// sẵn), quét nền xong thì sự kiện modSizeReady cập nhật riêng thẻ này
// (không tải lại cả lưới).
const sizeBytesRef = ref(props.modRef.sizeBytes ?? -1);
const sizeText = computed(() => formatModSize(sizeBytesRef.value));
const onModSizeReady = (mod) => {
    if (mod && mod.id === props.modRef.id) {
        sizeBytesRef.value = mod.sizeBytes;
    }
};

// Dấu bản mới Banana: kiểm tra nền lúc mở app có thể xong trước khi
// thẻ gắn vào lưới ảo nên đọc cờ sẵn trên ModData lúc gắn, rồi sự kiện
// gbUpdateReady cập nhật riêng thẻ này khi kiểm xong sau đó.
const gbHasUpdateRef = ref(props.modRef.gbHasUpdate ?? false);
const gbUpdatingRef = ref(false);
const gbUpdateTitle = computed(() => new TranslatedText(
    'A new version is available on GameBanana — click to update',
    'Có bản mới trên Banana — bấm để cập nhật').get());
const onGbUpdateReady = (mod, hasUpdate) => {
    if (mod && mod.id === props.modRef.id) {
        gbHasUpdateRef.value = !!hasUpdate;
    }
};
const updateFromBanana = async () => {
    if (gbUpdatingRef.value) return;
    gbUpdatingRef.value = true;
    try {
        await iManager.gbUpdateMod(props.modRef);
    } finally {
        gbUpdatingRef.value = false;
    }
};

// Số thứ tự lần tải ảnh gần nhất: bấm nút chuyển đổi lia lịa (hay bấm
// đúng lúc ảnh đầu tiên chưa tải xong) thì chỉ lần tải MỚI NHẤT mới được
// gán vào img, các lần cũ hơn về sau thì bỏ — không thì thẻ có thể kẹt
// ở bản ảnh trái với nút đang chọn.
let imageLoadToken = 0;

const getImage = async () => {
    // return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs%3D';
    // 直到需要时才加载图片，加载后保存到 img.value
    // 检查 props.modRef 是否存在
    if (props.lazyLoad) {
        if (props.modRef.preview == null) {
            //如果没有预览图片，则不显示图片
            ifDisplayImage.value = false;
            return '';
        }
        ifDisplayImage.value = true;
        return await props.modRef.getPreviewBase64(true, props.fullImage);
    }
    else {
        return await props.modRef.getPreviewBase64(true, props.fullImage);
    }
}

//==================== init ====================//

const enterWindow = async () => {
    // console.log(`modItem ${props.mod} enterWindow: lazyLoad, img loaded`);
    enteredWindow.value = true;
    if (props.lazyLoad && img.value == null) {
        const token = ++imageLoadToken;
        const url = await getImage();
        if (token === imageLoadToken) img.value = url;
    }
}

// Đổi ảnh gốc / ảnh thu nhỏ (nút bên phải +): thẻ nào đã hiện ảnh thì
// tải lại đúng bản mới — ảnh cũ vẫn hiện cho tới khi ảnh mới tải xong
// nên không chớp trắng. Thẻ chưa vào khung nhìn thì thôi, lúc lăn tới
// enterWindow sẽ tải đúng bản đang chọn.
watch(() => props.fullImage, async () => {
    if (!enteredWindow.value || !ifDisplayImage.value) return;
    const token = ++imageLoadToken;
    const url = await getImage();
    if (token === imageLoadToken) img.value = url;
});


//===================== 动画效果 =====================//
// Cards unmount when scrolled out of view (windowing) and mount again on the
// way back, so the clicked state is a computed over the shared selection
// set — the single source of truth — instead of a snapshot taken at mount.
const clicked = computed(() => selectedModIdSet.has(props.modRef.id));
// Chọn hàng loạt (Ctrl+bấm): viền xanh biển, riêng với chọn vàng.
const batchClicked = computed(() => batchSelectedModIdSet.has(props.modRef.id));
// Mod mới thêm đang hiện chữ NEW (31/12/2026): đọc danh sách id NEW
// trong config qua lớp phản ứng, gỡ NEW là thẻ vẽ lại ngay.
const isNewMod = computed(() => (g_config_vue.newModIds.value || []).includes(props.modRef.id));

// Nhãn tag nhỏ dưới tên mod (Đạt dặn 24/11, thay bản tên đổi màu
// 6 màu 23/11 mà anh chê nhìn khó chịu): tên về trắng mặc định,
// tag hiện chung dòng dung lượng ("Skin · 2 KB", tag trước dung
// lượng sau — Đạt dặn đổi vị trí 24/11), 1 màu xám nhạt
// duy nhất — kế thừa đúng màu dòng dung lượng, đồng bộ với chip
// tag ở khung phải (dùng chung khóa i18n modTag.*).
//
// VÌ SAO CHUNG DÒNG CHỨ KHÔNG DÒNG RIÊNG: đo thật thẻ Ngang đã
// chật sẵn — dòng đầu mô tả chỉ còn thừa 1.3px khi thẻ được chọn
// (đáy dòng 262.1 so với đáy khung 263.4); thêm dòng nhãn 20px
// sẽ che gần hết mô tả. Chung dòng thì không tốn chiều cao nào.
//
// LƯU Ý (lỗi Đạt báo 22:13): đổi tag HÀNG LOẠT sửa thẳng đối tượng
// gốc (getModInfoById trả về đúng đối tượng trong kho, không qua
// lớp phản ứng của Vue) nên Vue không tự biết tag đã đổi — computed
// cứ giữ nhãn cũ dù thẻ đã vẽ lại (data-tag thì đổi vì nó đọc trực
// tiếp lúc vẽ). Vì vậy nhãn còn phụ thuộc vào modInfoVersion:
// mỗi lần có sự kiện modInfoChanged cho đúng mod này thì tăng
// version, ép nhãn tính lại. Hộp sửa mod vẫn đi đường cũ (sửa qua
// lớp phản ứng) nên không ảnh hưởng.
const modInfoVersion = ref(0);
const displayTag = computed(() => {
    void modInfoVersion.value;
    const tag = props.modRef.tag;
    return isValidTag(tag) ? tag : null;
});
// Nhãn tag trước dung lượng ("Skin · 2 KB"); dung lượng chưa quét
// xong (rỗng) thì chỉ hiện tên tag, không có tag thì chỉ hiện dung
// lượng — không dấu chấm thừa ở đầu hay cuối.
const tagLabel = computed(() => {
    const tag = displayTag.value;
    return tag ? t(`modTag.${tag}`) : '';
});
const sizeTextSuffix = computed(() => {
    if (!sizeText.value) return '';
    return (tagLabel.value ? ' · ' : '') + sizeText.value;
});
const modItemRef = useTemplateRef('modItemRef');
const emit = defineEmits(['click'])

const click = (event) => {
    // Ctrl+bấm: thêm/bớt mod khỏi tập chọn hàng loạt (viền xanh biển),
    // không đụng tới chọn vàng, không tắt mod nào khác.
    if (event != null && (event.ctrlKey || event.metaKey)) {
        const newBatchClicked = toggleBatchSelection(props.modRef);
        modItemRef.value.setAttribute('batch-clicked', newBatchClicked);
        iManager.setCurrentMod(props.modRef);
        return;
    }
    // Bấm thường vào thẻ mod NEW 1 lần là gỡ chữ NEW vĩnh viễn
    // (31/12/2026). Ctrl+bấm ở nhánh trên không gỡ.
    iManager.markModBadgeSeen(props.modRef.id);
    // Chọn/bỏ chọn qua helper dùng chung với hàng danh sách (kèm luật
    // 1 mod/1 loại + báo mod bị tắt).
    const newClicked = toggleModSelection(iManager.data.modList || [], props.modRef);
    // Đồng bộ thuộc tính DOM ngay để CSS [clicked="true"] và playClickAnim
    // đọc đúng giá trị mới (binding :clicked của Vue chỉ cập nhật ở tick sau).
    modItemRef.value.setAttribute('clicked', newClicked);
    if (event != null) {
        playClickAnim(modItemRef.value, event, modItemRef.value.getBoundingClientRect());
        //emit('click', props.mod);
        // iManager.setLastClickedMod_ByName(props.mod);
        iManager.setCurrentMod(props.modRef);
        iManager.toggledModByName(props.modRef.name);
    }
    else {
        playClickAnim(modItemRef.value);
    }
}

const openEditModDialog = () => {
    iManager.setCurrentMod(props.modRef);
    // iManager.showDialog('edit-mod-dialog');
    DialogHelper.showDialog(DialogID.editModDialog);
}

//===================== ghim mod =====================//
// Nút ghim ở tiêu đề thẻ: bấm để ghim/bỏ ghim, mod đã ghim lên đầu danh
// sách. Lưu ngay vào mod.json để lần mở app sau vẫn còn.
const pinTitle = computed(() => props.modRef.pinned
    ? new TranslatedText('Unpin', 'Bỏ ghim').get()
    : new TranslatedText('Pin to top', 'Ghim lên đầu').get());

const togglePin = async () => {
    await toggleModPin(props.modRef);
};

//===================== di chuột đổi khung chi tiết =====================//
// Di chuột lên thẻ, giữ yên 0,25 giây → khung chi tiết bên phải đổi sang
// mod của thẻ này (giống bấm chọn, nhưng không đổi chọn vàng). Độ trễ để
// lia chuột nhanh qua nhiều thẻ không làm khung nhảy liên tục (Đạt dặn
// 20/11: sợ lag khi di chuột nhanh). Di chuột khỏi thẻ là hủy hẹn.
const HOVER_FOLLOW_DELAY_MS = 250;
let hoverFollowTimer = null;

const clearHoverFollow = () => {
    if (hoverFollowTimer !== null) {
        clearTimeout(hoverFollowTimer);
        hoverFollowTimer = null;
    }
};

const onCardHoverStart = () => {
    clearHoverFollow();
    hoverFollowTimer = setTimeout(() => {
        hoverFollowTimer = null;
        // Đã là mod đang xem thì thôi, khỏi vẽ lại khung.
        if (iManager.temp.currentMod !== props.modRef) {
            iManager.setCurrentMod(props.modRef);
        }
    }, HOVER_FOLLOW_DELAY_MS);
};

const onCardHoverEnd = () => {
    clearHoverFollow();
};

//===================== kéo-thả ảnh đổi bìa =====================//
// Thả file ảnh lên thẻ thì bìa của đúng mod đó đổi ngay (1.5.25 test3):
// ghi bằng cơ chế bìa chung (setModCoverFromFile — ghi file preview +
// thông báo "Updated cover" + vẽ lại thẻ). Thả file không phải ảnh thì
// để sự kiện nổi lên lưới như cũ (nhập mod / báo lỗi). Kéo file rê qua
// thẻ thì thẻ sáng viền để biết sẽ thả vào đây (đếm số lần vào/ra để
// viền không nhấp nháy khi rê qua ảnh con bên trong thẻ).
const coverDropOver = ref(false);
let coverDropDepth = 0;
const hasImageFile = (event) => {
    const files = event.dataTransfer ? event.dataTransfer.files : null;
    if (!files) return false;
    for (const f of files) {
        if (f.type && f.type.startsWith('image/')) return true;
    }
    return false;
};
const onCoverDragEnter = (event) => {
    if (!event.dataTransfer || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    coverDropDepth++;
    coverDropOver.value = true;
};
const onCoverDragOver = (event) => {
    if (!event.dataTransfer || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
};
const onCoverDragLeave = () => {
    coverDropDepth = Math.max(0, coverDropDepth - 1);
    if (coverDropDepth === 0) coverDropOver.value = false;
};
const onCoverDrop = async (event) => {
    coverDropDepth = 0;
    coverDropOver.value = false;
    if (!hasImageFile(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer.files;
    let imageFile = null;
    for (const f of files) {
        if (f.type && f.type.startsWith('image/')) { imageFile = f; break; }
    }
    if (!imageFile) return;
    await iManager.setModCoverFromFile(imageFile, props.modRef.name);
};

onMounted(() => {
    // Đổi ảnh preview (kéo thả ảnh mới vào thẻ, chọn ảnh khác trong hộp
    // sửa mod) thì thẻ phải đọc lại ảnh: trước đây thẻ chỉ tải ảnh 1 lần
    // lúc mới hiện (enterWindow) nên file đã đổi mà thẻ vẫn hiện ảnh cũ.
    // Chi tiết bên phải (modInfo) đã nghe sự kiện này từ trước, thẻ thì chưa.
    EventSystem.on(EventType.modInfoChanged, onModInfoChanged);
    EventSystem.on(EventType.modSizeReady, onModSizeReady);
    EventSystem.on(EventType.gbUpdateReady, onGbUpdateReady);
});

onUnmounted(() => {
    EventSystem.off(EventType.modInfoChanged, onModInfoChanged);
    EventSystem.off(EventType.modSizeReady, onModSizeReady);
    EventSystem.off(EventType.gbUpdateReady, onGbUpdateReady);
    clearHoverFollow();
});

// Thông tin mod đổi: chỉ đọc lại ảnh khi đúng là mod của thẻ này.
// Đồng thời tăng modInfoVersion để nhãn tag tính lại (đổi tag hàng
// loạt sửa thẳng đối tượng gốc nên computed nhãn không tự biết).
const onModInfoChanged = async (mod) => {
    if (mod && mod.id === props.modRef.id) {
        modInfoVersion.value++;
        img.value = await getImage();
    }
};

function playClickAnim(modItem, event = null, rect = null) {
    //获取鼠标相对于卡片的位置（百分比）
    let x, y, rotateX, rotateY;
    let rotateLevel = -20;
    const clicked = modItem.getAttribute('clicked') == 'true';
    if (event != null && rect != null) {
        //如果传入了event，则使用event的位置
        //获取鼠标相对于卡片的位置（百分比）
        x = (event.clientX - rect.left) / rect.width;
        y = (event.clientY - rect.top) / rect.height;
    }
    else {
        //如果没有传入event，且modItem.clicked为true，则设置为0，0.7，否则设置为0.7，0 偏移0.2*random
        x = !modItem.clicked ? 0 : Math.random() / 5 + 0.7;
        y = !modItem.clicked ? 0.7 : Math.random() / 5;
    }
    //根据鼠标相对于卡片的位置设置反转程度
    rotateX = 2 * (y - 0.5);
    rotateY = -2 * (x - 0.5);

    if (modItem.inWindow == undefined) {
        //如果modItem.inWindow未定义，则设置为true
        modItem.inWindow = true;
    }
    if (!modItem.inWindow) {
        //如果modItem不在视窗内，则不进行动画
        return;
    }

    if (modItem.inWindow == undefined) {
        //如果modItem.inWindow未定义，则设置为true
        modItem.inWindow = true;
    }

    if (modItem.inWindow == false) {
        //如果modItem不在视窗内，则不进行动画
        return;
    }

    //添加动画
    if (clicked) {

        modItem.animate([
            { transform: `perspective( 500px ) rotate3d(1,1,0,0deg)` },
            { transform: `perspective( 500px ) translate(${-rotateY * 15}px,${rotateX * 15}px) rotateX(${rotateX * rotateLevel}deg) rotateY(${rotateY * rotateLevel}deg) scale(1.05)` },
            //缩小一点
            { transform: `perspective( 500px ) translate(${-rotateY * 15}px,${rotateX * 15}px) rotateX(${rotateX * rotateLevel}deg) rotateY(${rotateY * rotateLevel}deg) scale(1)` },
            { transform: `perspective( 500px ) rotate3d(1,1,0,0deg)` }
        ], {
            duration: 600,
            easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
            iterations: 1
        });
    }
    else {
        modItem.animate([
            { transform: `perspective( 500px ) rotate3d(1,1,0,0deg)` },

            { transform: `perspective( 500px ) translate(${-rotateY * 5}px,${rotateX * 5}px) rotateX(${rotateX * rotateLevel}deg) rotateY(${rotateY * rotateLevel * 0.2}deg) scale(0.88)` },
            //缩小一点
            { transform: `perspective( 500px ) translate(${-rotateY * 5}px,${rotateX * 5}px) rotateX(${rotateX * rotateLevel}deg) rotateY(${rotateY * rotateLevel * 0.2}deg) scale(1)` },
            { transform: `perspective( 500px ) rotate3d(1,1,0,0deg)` }
        ], {
            duration: 800,
            easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
            iterations: 1
        });
    }

    //todo: 使用tween.js
}

//-==================== compact mode ====================-//
// Tỉ lệ cao/rộng theo kiểu thẻ (dọc 1.4 / gọn 0.6 như cũ; ngang 280/350
// / gọn 0.45) — hiệu ứng gọn/phồng dùng tỉ lệ này, phải khớp CSS.
const layoutRatios = computed(() => props.cardLayout === 'vertical'
    ? { normal: 1.4, compact: 0.6 }
    : { normal: 280 / 350, compact: 0.45 });

const enterCompactMode = (item) => {
    const normalH = props.cardWidth * layoutRatios.value.normal;
    const compactH = props.cardWidth * layoutRatios.value.compact;
    item.animate([
        { height: `${normalH}px` },
        { height: `${compactH}px` }
    ], {
        duration: 300,
        easing: 'ease-in-out',
        iterations: 1
    });
    //item下的slot=headline，slot=text，slot=subhead的div元素会缓缓上移
    //获取这些元素
    //遍历子元素，匹配slot属性
    item.childNodes.forEach(child => {
        if (child.slot == 'headline' || child.slot == 'subhead' || child.slot == 'text') {
            child.animate([
                { transform: `translateY(${normalH - compactH}px)` },
                { transform: 'translateY(0px)' }
            ], {
                duration: 300,
                easing: 'ease-in-out',
                iterations: 1
            });
        }
        if (child.slot == 'image') {
            //获取slot下的img元素
            const img = child.querySelector('img');
            if (img)
                img.animate([
                    { opacity: 1, filter: 'blur(0px)' },
                    { opacity: 0.2, filter: 'blur(5px)' }
                ], {
                    duration: 300,
                    easing: 'ease-in-out',
                    iterations: 1
                });
        }
    });
};
const exitCompactMod = (item) => {
    const normalH = props.cardWidth * layoutRatios.value.normal;
    const compactH = props.cardWidth * layoutRatios.value.compact;
    item.animate([
        { height: `${compactH}px` },
        { height: `${normalH}px` }
    ], {
        duration: 300,
        easing: 'ease-in-out',
        iterations: 1
    });

    //item下的slot=headline，slot=text，slot=subhead的div元素会缓缓下移
    //获取这些元素
    //遍历子元素，匹配slot属性

    item.childNodes.forEach(child => {
        if (child.slot == 'headline' || child.slot == 'subhead' || child.slot == 'text') {
            child.animate([
                { transform: `translateY(-${normalH - compactH}px)` },
                { transform: 'translateY(0px)' }
            ], {
                duration: 300,
                easing: 'ease-in-out',
                iterations: 1
            });
        }
        if (child.slot == 'image') {
            //获取slot下的img元素
            const img = child.querySelector('img');
            if (img)
                img.animate([
                    { opacity: 0.2, filter: 'blur(5px)' },
                    { opacity: 1, filter: 'blur(0px)' }
                ], {
                    duration: 300,
                    easing: 'ease-in-out',
                    iterations: 1
                });
        }
    });
}

watch(() => props.compactMode, (newVal, oldVal) => {
    //debug
    // console.log(`modItem ${props.mod} compactMode changed from ${oldVal} to ${newVal}`);

    const modItem = modItemRef.value;
    //debug
    // console.log(`modItem ${modItem.id} inWindow:${modItem.getAttribute('inWindow')}`);
    // 如果 为 hidden，则不进行动画
    if (modItem.classList.contains('hidden')) {
        return;
    }
    if (modItem.getAttribute('inWindow') != 'true') {
        //如果modItem不在视窗内，则不进行动画
        return;
    }
    if (newVal) {
        enterCompactMode(modItemRef.value);
    }
    else {
        exitCompactMod(modItemRef.value);
    }
})




defineExpose({
    click,
    playClickAnim,
    enterWindow
})
</script>

<style>
.mod-item.hidden {
    display: none;
}

.mod-item[clicked="true"] {
    perspective: 500px;
    background-color: var(--s-color-surface-container-low);
    border: 5px solid transparent;
    background-clip: padding-box, border-box;
    background-origin: padding-box, border-box;
    background-image: linear-gradient(to right, var(--s-color-surface-container-low), var(--s-color-surface-container-low)), linear-gradient(90deg, var(--s-color-primary), var(--s-color-secondary));
    box-sizing: border-box;
    transform: rotate3d(1, 1, 0, 0deg);
    border-radius: 12px;
}

.mod-item[clicked="false"] {
    perspective: 500px;
    background-color: var(--s-color-surface-container-low);
    border: 1px solid transparent;
    border: "";
    transform: rotate3d(1, 1, 0, 0deg);
    border-radius: 12px;
}

/* Khung lồng cho ảnh bìa ĐÃ BỎ (Đạt dặn 23/11: quay về bản chưa có
   khung lồng) — ảnh lại tràn tới sát viền thẻ như trước. Giữ lại:
   div ảnh rộng 100% (sửa lỗi ảnh chòi 5px mép phải khi chọn) và ảnh
   dọc kéo dài × 1.0 (Đạt dặn riêng 23/11). */

/* Chọn hàng loạt (Ctrl+bấm): viền xanh biển, riêng với chọn vàng. */
.mod-item[batch-clicked="true"] {
    border: 5px solid #2196F3;
    box-sizing: border-box;
    border-radius: 12px;
}

/* Xem trước lúc bôi đen: viền nét đứt ngoài thẻ (không đè lên viền
   chọn 5px), vàng = sắp chọn Áp Dụng, xanh = sắp chọn hàng loạt. */
.mod-item[marquee="apply"] {
    outline: 3px dashed rgba(220, 254, 0, 0.9);
    outline-offset: 2px;
}
.mod-item[marquee="batch"] {
    outline: 3px dashed rgba(33, 150, 243, 0.95);
    outline-offset: 2px;
}

/* Cả 2 loại chọn: 1 viền đỏ duy nhất (Đạt dặn 20/11) — thay cho kiểu
   cũ viền vàng + vòng xanh chồng nhau. background-image: none để tắt
   vệt vàng gradient của trạng thái chọn vàng (nền tối của thẻ vẫn giữ
   nguyên nhờ background-color). */
.mod-item[clicked="true"][batch-clicked="true"] {
    border: 5px solid #F44336;
    background-image: none;
    outline: none;
}

/* Kéo file ảnh rê qua thẻ (1.5.25 test3): viền vàng ngoài thẻ cho biết
   thả vào đây sẽ đổi bìa mod này (dạng outline để không đè lên viền
   chọn như kiểu xem trước lúc bôi đen). */
.mod-item.cover-drop-hover {
    outline: 3px solid var(--s-color-primary);
    outline-offset: 2px;
}

.mod-item {
    perspective: 500px;
    /* Kích thước theo mức phóng to: biến --card-width đặt trên
       #mod-container (mặc định 350px); ngang: cao = rộng × 280/350,
       ảnh = rộng × 0.5 (thẻ 350×280 — Đạt dặn 20/11); dọc thì xem
       .mod-item[data-layout="vertical"] bên dưới (250×350 như cũ).
       Sober s-card mặc định max-width 280px — bỏ giới hạn đó thì thẻ mới
       phóng to được tới 450px. */
    position: relative;
    width: var(--card-width, 350px);
    max-width: none;
    height: calc(var(--card-width, 350px) * 280 / 350);
    /* Gỡ cả margin-top: rule toàn cục s-card trong style.css đặt
       margin: 6px 0 cho mọi thẻ, chỗ này trước đây chỉ gỡ margin-bottom
       nên thẻ nào cũng lún 6px dưới đỉnh hàng của nó — hàng cuối chòi
       6px khỏi đáy lưới, làm khung lăn thừa 6px lăn được dù lưới vừa
       gọn trong khung nhìn (Đạt thấy 22/11: mod 2-3 hàng lăn được 1
       xíu). Gỡ nốt margin-top thì thẻ khớp đúng hàng, khe giữa các
       hàng vẫn 12px như cũ (khe do gap của lưới, không do margin). */
    margin-top: 0px;
    margin-bottom: 0px;
    will-change: transform;

    transition: x, y 0.5s cubic-bezier(.36, -0.64, .34, 1.76);

    >div[slot="image"] {
        /* Rộng 100% khung chứa, KHÔNG ghi cứng --card-width: thẻ dùng
           border-box nên viền (1px thường, 5px khi chọn) ăn vào trong
           — rộng cứng làm div ảnh chòi 5px ra mép phải khi chọn, thẻ
           cắt mất làm ảnh mất 5px mép phải khi chọn (Đạt bắt được
           22/11). Rộng 100% thì div vừa đúng khung chứa ở cả 2 trạng
           thái. */
        width: 100%;
        height: calc(var(--card-width, 350px) * 0.5);
    }
}

/* Kiểu dọc: y hệt thông số cũ (thẻ 250×350, ảnh × 0.8). Từng kéo ảnh
   lên × 1.0 (23/11) rồi Đạt dặn thu về: ảnh to làm cả lưới hình ngợp
   mắt, nên về lại cỡ cũ. */
.mod-item[data-layout="vertical"] {
    width: var(--card-width, 250px);
    height: calc(var(--card-width, 250px) * 1.4);
}
.mod-item[data-layout="vertical"] > div[slot="image"] {
    width: 100%;
    height: calc(var(--card-width, 250px) * 0.8);
}

.mod-item img {
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    object-fit: cover;
    user-drag: none;
    -webkit-user-drag: none;
}

.mod-item #mod-item-headline {
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    margin-top: 12px;
}

.mod-item #mod-item-headline .mod-item-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    /* Tên mod xám nhạt (Đạt thử 31/12/2026): nhiều mod chữ trắng
       rối mắt, để xám cho dịu; mod đang bật trắng sáng ở rule dưới
       để mắt bắt ngay mod đang dùng. */
    color: rgba(255, 255, 255, 0.55);
    /* Tiêu đề nhỏ theo thẻ khi thu nhỏ dưới 100% (24px ở 250px; 19.2px ở
    200px; 14.4px ở 150px; 9.6px ở 100px); thẻ to hơn 100% thì min() giữ
    nguyên 24px. line-height đi kèm để hàng tiêu đề co theo chữ. */
    font-size: min(24px, calc(var(--card-width, 350px) * 0.096));
    line-height: 1.6;
}

/* Mod đang bật: tên trắng sáng như cũ (31/12/2026, xem rule trên). */
.mod-item[clicked="true"] #mod-item-headline .mod-item-name {
    color: #ffffff;
}

/* Viên NEW góc trên trái thẻ (31/12/2026): vàng chữ đen như dấu
   Bản mới, không nhận chuột để không chặn bấm thẻ. */
.mod-item .mod-new-badge {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 2;
    height: 24px;
    padding: 0 10px;
    border-radius: 12px;
    background-color: var(--s-color-primary);
    color: var(--s-color-on-primary);
    font-size: 13px;
    font-weight: 700;
    line-height: 24px;
    letter-spacing: 0.5px;
    pointer-events: none;
}

/* Thẻ gọn: hàng tên nằm sát đỉnh thẻ nên viên NEW đè chữ đầu tên —
   đẩy hàng tên sang phải nhường chỗ cho viên. */
.mod-item[compact="true"]:has(.mod-new-badge) #mod-item-headline {
    padding-left: 54px;
}

.mod-item .pin-btn {
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
    color: var(--s-color-on-surface-variant);
    opacity: 0.55;
}

.mod-item .pin-btn:hover {
    opacity: 1;
    background: var(--s-color-surface-container-high);
}

.mod-item .pin-btn.pinned {
    opacity: 1;
    color: var(--s-color-primary);
}

.mod-item .pin-btn svg {
    fill: currentColor;
}

/* Dấu bản mới Banana (1.5.25): viên vàng chữ "Update"/"Bản mới" ở hàng
   tiêu đề, bấm là cập nhật; đang cập nhật thì mờ đi (bấm nữa cũng bị
   chặn trong updateFromBanana). */
.mod-item .gb-update-btn {
    flex-shrink: 0;
    height: 26px;
    padding: 0 10px;
    border: none;
    border-radius: 13px;
    background-color: var(--s-color-primary);
    color: var(--s-color-on-primary);
    font-size: 13px;
    font-weight: 700;
    line-height: 26px;
    cursor: pointer;
    white-space: nowrap;
}

.mod-item .gb-update-btn.updating {
    opacity: 0.6;
    cursor: default;
}


.mod-item #mod-item-text {
    /* Ngang: ~60px ở rộng 350 (280 − ảnh 175 − tên ~45); dọc 100px như
       cũ (xem rule .mod-item[data-layout="vertical"] bên dưới). */
    height: calc(var(--card-width, 350px) * 0.171);
    /* margin-top âm cũ (-10px) dùng để kéo sát vào dòng tên nhân vật
       phía trên; bỏ dòng đó rồi thì kéo âm làm mô tả chồng lên tên. */
    margin-top: 0;
    border: 0;
    display: flex;
    flex-direction: column;
}

.mod-item[data-layout="vertical"] #mod-item-text {
    height: 100px;
}

.mod-item s-scroll-view {
    flex: 1;
    min-height: 0;
    width: 110%;
}

/* Dung lượng thư mục mod: chữ nhỏ kiểu dòng đếm mod (14px, xám
   nhạt), ngay dưới tên mod, thẳng lề trái với tên (Đạt dặn 20/11).
   Dòng cố định 20px trên đầu ô chữ (flex cột); ô lăn mô tả chiếm
   phần còn lại nên không còn chữ nào bị che. */
.mod-item .mod-item-size {
    flex-shrink: 0;
    height: 20px;
    line-height: 20px;
    text-align: left;
    font-size: 14px;
    color: var(--s-color-on-surface-variant);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.mod-item .placeholder {
    height: 80px;
    border: 0;
}

.mod-item[compact="true"] {
    width: var(--card-width, 350px);
    height: calc(var(--card-width, 350px) * 0.45);
    transition: all 0.4s;
}

.mod-item[compact="true"][data-layout="vertical"] {
    width: var(--card-width, 250px);
    height: calc(var(--card-width, 250px) * 0.6);
}

.mod-item[compact="true"] img {
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    object-fit: cover;
    /* position: absolute; */
    filter: blur(5px);
    opacity: 0.2;
}

.mod-item[compact="true"] div[slot="image"] {
    position: absolute;
    z-index: -1;
}
</style>
