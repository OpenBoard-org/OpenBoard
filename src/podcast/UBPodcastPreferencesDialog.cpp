/*
 * Copyright (C) 2015-2022 Département de l'Instruction Publique (DIP-SEM)
 *
 * Copyright (C) 2013 Open Education Foundation
 *
 * Copyright (C) 2010-2013 Groupement d'Intérêt Public pour
 * l'Education Numérique en Afrique (GIP ENA)
 *
 * This file is part of OpenBoard.
 *
 * OpenBoard is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, version 3 of the License,
 * with a specific linking exception for the OpenSSL project's
 * "OpenSSL" library (or with modified versions of it that use the
 * same license as the "OpenSSL" library).
 *
 * OpenBoard is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with OpenBoard. If not, see <http://www.gnu.org/licenses/>.
 */

#include "UBPodcastPreferencesDialog.h"

#include <QCheckBox>
#include <QDialogButtonBox>
#include <QGridLayout>
#include <QGroupBox>
#include <QHBoxLayout>
#include <QIcon>
#include <QLabel>
#include <QPushButton>
#include <QTabWidget>
#include <QToolButton>
#include <QVBoxLayout>

#include "core/UBApplication.h"
#include "core/UBSettings.h"
#include "gui/UBMainWindow.h"


UBPodcastPreferencesDialog::UBPodcastPreferencesDialog(QWidget* parent,
                                                   const QStringList& podcastAudioRecordingDevices,
                                                   const QString podcastAudioRecordingOption,
                                                   const QStringList& podcastProfileNames,
                                                   const QString podcastProfile,
                                                   const int podcastFrameRate,
                                                   const int podcastBitRate,
                                                   const QList<int>& podcastBitRateDivisor,
                                                   const QList<int>& podcastHorizontalResolution,
                                                   const bool podcastPublishToIntranet,
                                                   const bool podcastPublishToYoutube)
    : QDialog(parent)
    , mPodcastAudioRecordingDevices(podcastAudioRecordingDevices)
    , mPodcastProfileNames(podcastProfileNames)
    , mPodcastBitRateDivisor(podcastBitRateDivisor)
{
    setModal(true);
    setWindowTitle(tr("Podcast Preferences"));
    setMinimumWidth(520);
    setObjectName(QStringLiteral("podcastPreferencesDialog"));

    QVBoxLayout* mainLayout = new QVBoxLayout(this);
    mainLayout->setContentsMargins(20, 18, 20, 18);
    mainLayout->setSpacing(16);

    QWidget* recordingWidget = new QWidget(this);
    QVBoxLayout* recordingLayout = new QVBoxLayout(recordingWidget);
    recordingLayout->setContentsMargins(20, 18, 20, 18);
    recordingLayout->setSpacing(16);

    const QString audioDeviceSelectorToolTip = tr("The selected audio device applies to all profiles.");

    QWidget* audioWidget = new QWidget(recordingWidget);
    audioWidget->setObjectName(QStringLiteral("podcastPreferencesHeader"));
    QHBoxLayout* audioLayout = new QHBoxLayout(audioWidget);
    audioLayout->setContentsMargins(14, 12, 14, 12);
    audioLayout->setSpacing(12);

    QLabel* audioLabel = new QLabel(tr("Audio Recording Device"), audioWidget);
    audioLabel->setObjectName(QStringLiteral("podcastPreferencesHeaderLabel"));
    audioLabel->setToolTip(audioDeviceSelectorToolTip);
    mNoAudioCheckBox = new QCheckBox(tr("Don't record audio"));
    mNoAudioCheckBox->setToolTip(audioDeviceSelectorToolTip);
    mDefaultAudioCheckBox = new QCheckBox(tr("Use default audio input"));
    mDefaultAudioCheckBox->setToolTip(audioDeviceSelectorToolTip);
    mAudioDeviceSelector = new QComboBox(audioWidget);
    mAudioDeviceSelector->addItems(mPodcastAudioRecordingDevices);
    if (podcastAudioRecordingOption != "Default" &&
        podcastAudioRecordingOption != "None" &&
        !mPodcastAudioRecordingDevices.contains(podcastAudioRecordingOption))
    {
        mPodcastAudioRecordingDevices.prepend(podcastAudioRecordingOption);
        mAudioDeviceSelector->insertItem(0, tr("%1 (not connected)").arg(podcastAudioRecordingOption));
    }
    mAudioDeviceSelector->setToolTip(audioDeviceSelectorToolTip);
    connect(mNoAudioCheckBox, SIGNAL(toggled(bool)), this, SLOT(toggleNoAudioDevice(bool)));
    connect(mDefaultAudioCheckBox, SIGNAL(toggled(bool)), this, SLOT(toggleDefaultAudioDevice(bool)));
    if (podcastAudioRecordingOption == "None")
    {
        setNoAudioDevice();
    }
    else if (podcastAudioRecordingOption == "Default")
    {
        setDefaultAudioDevice();
    }
    else
    {
        mAudioDeviceSelector->setCurrentIndex(mPodcastAudioRecordingDevices.indexOf(podcastAudioRecordingOption));
        setAudioDeviceSelector();
    }
    audioLayout->addWidget(audioLabel);
    audioLayout->addWidget(mNoAudioCheckBox);
    audioLayout->addWidget(mDefaultAudioCheckBox);
    audioLayout->addWidget(mAudioDeviceSelector);
    recordingLayout->addWidget(audioWidget);

    QWidget* profileSelectionWidget = new QWidget(recordingWidget);
    profileSelectionWidget->setObjectName(QStringLiteral("podcastPreferencesHeader"));
    QHBoxLayout* profileSelectionLayout = new QHBoxLayout(profileSelectionWidget);
    profileSelectionLayout->setContentsMargins(14, 12, 14, 12);
    profileSelectionLayout->setSpacing(12);

    QLabel* profileSelectionLabel = new QLabel(tr("Recording profile"), profileSelectionWidget);
    profileSelectionLabel->setObjectName(QStringLiteral("podcastPreferencesHeaderLabel"));
    mProfileSelector = new QComboBox(profileSelectionWidget);
    for (const QString profileName : mPodcastProfileNames)
    {
        mProfileSelector->addItem(tr(profileName.toUtf8().data()));
    }
    if (!mPodcastProfileNames.contains(podcastProfile))
    {
        mPodcastProfileNames.prepend(podcastProfile);
        mProfileSelector->insertItem(0, tr("%1 (unknown profile)").arg(podcastProfile));
    }
    mProfileSelector->setCurrentIndex(mPodcastProfileNames.indexOf(podcastProfile));
    profileSelectionLayout->addWidget(profileSelectionLabel);
    profileSelectionLayout->addStretch();
    profileSelectionLayout->addWidget(mProfileSelector);
    recordingLayout->addWidget(profileSelectionWidget);

    QGroupBox* advancedSettingsGroupBox = new QGroupBox(tr("Advanced Settings"), recordingWidget);
    advancedSettingsGroupBox->setObjectName(QStringLiteral("podcastPreferencesAdvancedSettings"));
    QVBoxLayout* advancedSettingsLayout = new QVBoxLayout(advancedSettingsGroupBox);
    advancedSettingsLayout->setContentsMargins(14, 12, 14, 12);
    advancedSettingsLayout->setSpacing(12);

    QWidget* profileSettingsWidget = new QWidget(advancedSettingsGroupBox);
    advancedSettingsGroupBox->setObjectName(QStringLiteral("podcastPreferencesProfileSettings"));
    QGridLayout* profileSettingsLayout = new QGridLayout(profileSettingsWidget);
    profileSettingsLayout->setColumnStretch(1, 1);

    const QString frameRateFormToolTip = tr("Maximum number of recorded frames per second. Applies to all profiles.");
    const QString frameRateUnitToolTip = tr("Frames per second");

    mFrameRateSpinBox = new QSpinBox(profileSettingsWidget);
    mFrameRateSpinBox->setObjectName(QStringLiteral("podcastPreferencesSpinBox"));
    mFrameRateSpinBox->setRange(1, 1000);
    mFrameRateSpinBox->setValue(podcastFrameRate);
    mFrameRateSpinBox->setSingleStep(1);
    mFrameRateSpinBox->setToolTip(frameRateFormToolTip);
    connect(mFrameRateSpinBox, SIGNAL(valueChanged(int)), this, SLOT(frameRateChanged(int)));
    QLabel* frameRateLabel = new QLabel(tr("Frame rate limit"), profileSettingsWidget);
    frameRateLabel->setObjectName(QStringLiteral("podcastPreferencesHeaderLabel"));
    frameRateLabel->setToolTip(frameRateFormToolTip);
    QLabel* frameRateUnit = new QLabel(tr("fps"), profileSettingsWidget);
    frameRateUnit->setObjectName(QStringLiteral("podcastPreferencesUnitLabel"));
    frameRateUnit->setToolTip(frameRateUnitToolTip);
    profileSettingsLayout->addWidget(frameRateLabel, 0, 0);
    profileSettingsLayout->addWidget(mFrameRateSpinBox, 0, 2);
    profileSettingsLayout->addWidget(frameRateUnit, 0, 3);

    const QString bitRateFormToolTip = tr("The base bit rate is scaled depending on the profile.");
    const QString bitRateUnitToolTip = tr("Kilobits per second = 1000 bits per second");

    mBitRateSpinBox = new QSpinBox(profileSettingsWidget);
    mBitRateSpinBox->setObjectName(QStringLiteral("podcastPreferencesSpinBox"));
    mBitRateSpinBox->setRange(1, 1000000);
    mBitRateSpinBox->setValue(podcastBitRate / 1000);
    mBitRateSpinBox->setSingleStep(1);
    mBitRateSpinBox->setToolTip(bitRateFormToolTip);
    connect(mBitRateSpinBox, SIGNAL(valueChanged(int)), this, SLOT(bitRateChanged(int)));
    QLabel* bitRateLabel = new QLabel(tr("Bit rate guidance"), profileSettingsWidget);
    bitRateLabel->setObjectName(QStringLiteral("podcastPreferencesHeaderLabel"));
    bitRateLabel->setToolTip(bitRateFormToolTip);
    QLabel* bitRateUnit = new QLabel(tr("kbit/s"), profileSettingsWidget);
    bitRateUnit->setObjectName(QStringLiteral("podcastPreferencesUnitLabel"));
    bitRateUnit->setToolTip(bitRateUnitToolTip);
    profileSettingsLayout->addWidget(bitRateLabel, 1, 0);
    profileSettingsLayout->addWidget(mBitRateSpinBox, 1, 2);
    profileSettingsLayout->addWidget(bitRateUnit, 1, 3);

    advancedSettingsLayout->addWidget(profileSettingsWidget);

    QWidget* profileOverviewWidget = new QWidget(advancedSettingsGroupBox);
    profileOverviewWidget->setObjectName(QStringLiteral("podcastPreferencesProfileOverview"));
    QGridLayout* profileOverviewLayout = new QGridLayout(profileOverviewWidget);
    for (int i = 0; i < podcastProfileNames.size(); ++i) {
        const QString profileName = podcastProfileNames[i];
        QLabel* profileNameLabel = new QLabel(tr(profileName.toUtf8().data()), profileOverviewWidget);
        profileNameLabel->setObjectName(QStringLiteral("podcastPreferencesProfileOverviewName"));

        const QString bitRateToolTip = tr("The bit rate determines the quality of each frame.");
        QLabel* bitRateOverviewLabel = new QLabel(tr("Bit rate"), profileOverviewWidget);
        bitRateOverviewLabel->setToolTip(bitRateToolTip);
        QWidget* bitRateOverviewValueWidget = new QWidget(profileOverviewWidget);
        QHBoxLayout* bitRateOverviewValueLayout = new QHBoxLayout(bitRateOverviewValueWidget);
        const int bitRate = podcastBitRate / 1000 / mPodcastBitRateDivisor[i];
        QLabel* bitRateOverviewValue = new QLabel(QString::number(bitRate), bitRateOverviewValueWidget);
        bitRateOverviewValue->setObjectName(QStringLiteral("podcastPreferencesProfileOverviewValue"));
        bitRateOverviewValue->setAlignment(Qt::AlignRight);
        bitRateOverviewValue->setToolTip(bitRateToolTip);
        QLabel* bitRateOverviewUnit = new QLabel(tr("kbit/s"), bitRateOverviewValueWidget);
        bitRateOverviewUnit->setObjectName(QStringLiteral("podcastPreferencesOverviewUnit"));
        bitRateOverviewUnit->setToolTip(bitRateUnitToolTip);
        bitRateOverviewValueLayout->addStretch();
        bitRateOverviewValueLayout->addWidget(bitRateOverviewValue);
        bitRateOverviewValueLayout->addWidget(bitRateOverviewUnit);

        const QString frameRateToolTip = tr("The frame rate determines how quickly changes are recorded.");
        QLabel* frameRateOverviewLabel = new QLabel(tr("Frame rate"), profileOverviewWidget);
        frameRateLabel->setToolTip(frameRateToolTip);
        QWidget* frameRateOverviewValueWidget = new QWidget(profileOverviewWidget);
        QHBoxLayout* frameRateOverviewValueLayout = new QHBoxLayout(frameRateOverviewValueWidget);
        QLabel* frameRateOverviewValue = new QLabel(QString::number(podcastFrameRate), frameRateOverviewValueWidget);
        frameRateOverviewValue->setObjectName(QStringLiteral("podcastPreferencesProfileOverviewValue"));
        frameRateOverviewValue->setAlignment(Qt::AlignRight);
        frameRateOverviewValue->setToolTip(frameRateToolTip);
        QLabel* frameRateOverviewUnit = new QLabel(tr("fps"), frameRateOverviewValueWidget);
        frameRateOverviewUnit->setObjectName(QStringLiteral("podcastPreferencesOverviewUnit"));
        frameRateOverviewUnit->setToolTip(frameRateUnitToolTip);
        frameRateOverviewValueLayout->addStretch();
        frameRateOverviewValueLayout->addWidget(frameRateOverviewValue);
        frameRateOverviewValueLayout->addWidget(frameRateOverviewUnit);

        const QString widthToolTip = tr("The width determines the size of each frame. The height is scaled to keep the aspect ratio of the board.");
        const QString widthUnitToolTip = tr("Pixels");
        QLabel* widthOverviewLabel = new QLabel(tr("Width"), profileOverviewWidget);
        widthOverviewLabel->setToolTip(widthToolTip);
        QWidget* widthOverviewValueWidget = new QWidget(profileOverviewWidget);
        QHBoxLayout* widthOverviewValueLayout = new QHBoxLayout(widthOverviewValueWidget);
        QLabel* widthOverviewValue = new QLabel(QString::number(podcastHorizontalResolution[i]), widthOverviewValueWidget);
        widthOverviewValue->setObjectName(QStringLiteral("podcastPreferencesProfileOverviewValue"));
        widthOverviewValue->setAlignment(Qt::AlignRight);
        widthOverviewValue->setToolTip(widthToolTip);
        QLabel* widthOverviewUnit = new QLabel(tr("px"), widthOverviewValueWidget);
        widthOverviewUnit->setObjectName(QStringLiteral("podcastPreferencesOverviewUnit"));
        widthOverviewUnit->setToolTip(widthUnitToolTip);
        widthOverviewValueLayout->addStretch();
        widthOverviewValueLayout->addWidget(widthOverviewValue);
        widthOverviewValueLayout->addWidget(widthOverviewUnit);

	mFrameRateProfileValues.emplaceBack(frameRateOverviewValue);
        mBitRateProfileValues.emplaceBack(bitRateOverviewValue);

        profileOverviewLayout->addWidget(profileNameLabel, 0, 2 * i, 1, 2);
        profileOverviewLayout->addWidget(bitRateOverviewLabel, 1, 2 * i);
        profileOverviewLayout->addWidget(bitRateOverviewValueWidget, 1, 2 * i + 1);
        profileOverviewLayout->addWidget(frameRateOverviewLabel, 2, 2 * i);
        profileOverviewLayout->addWidget(frameRateOverviewValueWidget, 2, 2 * i + 1);
        profileOverviewLayout->addWidget(widthOverviewLabel, 3, 2 * i);
        profileOverviewLayout->addWidget(widthOverviewValueWidget, 3, 2 * i + 1);
    }

    advancedSettingsLayout->addWidget(profileOverviewWidget);

    recordingLayout->addWidget(advancedSettingsGroupBox);

    QWidget* hintWidget = new QWidget(recordingWidget);
    hintWidget->setObjectName(QStringLiteral("podcastPreferencesHint"));
    QHBoxLayout* hintLayout = new QHBoxLayout(hintWidget);
    hintLayout->setContentsMargins(14, 10, 14, 10);
    hintLayout->setSpacing(10);

    QLabel* hintIcon = new QLabel(hintWidget);
    hintIcon->setObjectName(QStringLiteral("podcastPreferencesHintIcon"));
    hintIcon->setPixmap(QIcon(QStringLiteral(":/images/toolbar/tip.png")).pixmap(20, 20));
    hintIcon->setAlignment(Qt::AlignTop | Qt::AlignHCenter);

    QLabel* hintLabel = new QLabel(
        tr("Frame rate and bit rate are dynamically adjusted during recording to record changes while keeping the file size small."),
        hintWidget);
    hintLabel->setObjectName(QStringLiteral("podcastPreferencesHintText"));
    hintLabel->setWordWrap(true);

    hintLayout->addWidget(hintIcon, 0, Qt::AlignTop);
    hintLayout->addWidget(hintLabel, 1);
    recordingLayout->addWidget(hintWidget);

    QWidget* publish = new QWidget(this);
    QVBoxLayout* publishLayout = new QVBoxLayout(publish);
    publishLayout->setContentsMargins(8, 14, 8, 6);
    publishLayout->setSpacing(14);

    mPublishToIntranet = new QCheckBox(tr("Publish to Intranet"));
    mPublishToIntranet->setChecked(podcastPublishToIntranet);
    mPublishToYoutube = new QCheckBox(tr("Publish to Youtube"));
    mPublishToYoutube->setChecked(podcastPublishToYoutube);
    publishLayout->addWidget(mPublishToIntranet);
    publishLayout->addWidget(mPublishToYoutube);

    publishLayout->addStretch();

    QTabWidget* mainTabs = new QTabWidget(this);
    mainTabs->addTab(recordingWidget, tr("Recording"));
    mainTabs->addTab(publish, tr("Upload"));
    mainLayout->addWidget(mainTabs);

    QDialogButtonBox* buttons = new QDialogButtonBox(QDialogButtonBox::Ok | QDialogButtonBox::Cancel, this);
    buttons->setObjectName(QStringLiteral("podcastPreferencesButtonBox"));
    QPushButton* defaultSettingsButton = buttons->addButton(tr("Default settings"), QDialogButtonBox::ResetRole);
    defaultSettingsButton->setObjectName(QStringLiteral("podcastPreferencesResetButton"));
    connect(defaultSettingsButton, SIGNAL(clicked()), this, SLOT(resetDefaultSettings()));
    connect(buttons, SIGNAL(accepted()), this, SLOT(accept()));
    connect(buttons, SIGNAL(rejected()), this, SLOT(reject()));
    mainLayout->addWidget(buttons);
}


QString UBPodcastPreferencesDialog::podcastAudioRecordingOption() const
{
    if (mNoAudioCheckBox && mNoAudioCheckBox->isChecked())
    {
        return "None";
    }
    if (mDefaultAudioCheckBox && mDefaultAudioCheckBox->isChecked())
    {
        return "Default";
    }
    const int currentIndex = mAudioDeviceSelector->currentIndex();
    if (0 <= currentIndex && currentIndex < mPodcastAudioRecordingDevices.size())
    {
        return mPodcastAudioRecordingDevices[currentIndex];
    }
    return "";
}

QString UBPodcastPreferencesDialog::podcastProfile() const
{
    const int currentIndex = mProfileSelector->currentIndex();
    if (0 <= currentIndex && currentIndex < mPodcastProfileNames.size())
    {
        return mPodcastProfileNames[currentIndex];
    }
    return "";
}

int UBPodcastPreferencesDialog::podcastBitRate() const
{
    return mBitRateSpinBox->value() * 1000;
}

int UBPodcastPreferencesDialog::podcastFrameRate() const
{
    return mFrameRateSpinBox->value();
}

bool UBPodcastPreferencesDialog::podcastPublishToIntranet() const
{
    return mPublishToIntranet->isChecked();
}

bool UBPodcastPreferencesDialog::podcastPublishToYoutube() const
{
    return mPublishToYoutube->isChecked();
}

void UBPodcastPreferencesDialog::bitRateChanged(int bitRate)
{
    for (int i = 0; i < mBitRateProfileValues.size(); ++i)
    {
        mBitRateProfileValues[i]->setNum(bitRate / mPodcastBitRateDivisor[i]);
    }
}

void UBPodcastPreferencesDialog::frameRateChanged(int frameRate)
{
    for (QLabel* label : mFrameRateProfileValues)
    {
        label->setNum(frameRate);
    }
}

void UBPodcastPreferencesDialog::toggleNoAudioDevice(bool checked)
{
    if (checked)
    {
        setNoAudioDevice();
    }
    else
    {
        setDefaultAudioDevice();
    }
}

void UBPodcastPreferencesDialog::setNoAudioDevice()
{
    mNoAudioCheckBox->setChecked(true);
    mNoAudioCheckBox->setEnabled(true);
    mDefaultAudioCheckBox->setChecked(false);
    mDefaultAudioCheckBox->setEnabled(true);
    mAudioDeviceSelector->setEnabled(false);
}

void UBPodcastPreferencesDialog::toggleDefaultAudioDevice(bool checked)
{
    if (checked)
    {
        setDefaultAudioDevice();
    }
    else if (mNoAudioCheckBox && !mNoAudioCheckBox->isChecked())
    {
        mAudioDeviceSelector->setEnabled(true);
    }
}

void UBPodcastPreferencesDialog::setDefaultAudioDevice()
{
    mNoAudioCheckBox->setChecked(false);
    mNoAudioCheckBox->setEnabled(true);
    mDefaultAudioCheckBox->setChecked(true);
    mDefaultAudioCheckBox->setEnabled(true);
    mAudioDeviceSelector->setEnabled(false);
}

void UBPodcastPreferencesDialog::setAudioDeviceSelector()
{
    mNoAudioCheckBox->setChecked(false);
    mNoAudioCheckBox->setEnabled(true);
    mDefaultAudioCheckBox->setChecked(false);
    mDefaultAudioCheckBox->setEnabled(true);
    mAudioDeviceSelector->setEnabled(true);
}

void UBPodcastPreferencesDialog::resetDefaultSettings()
{
    setDefaultAudioDevice();
    mProfileSelector->setCurrentIndex(mPodcastProfileNames.indexOf("Medium"));
    mBitRateSpinBox->setValue(1700);
    mFrameRateSpinBox->setValue(10);
    mPublishToIntranet->setChecked(false);
    mPublishToYoutube->setChecked(false);
}
